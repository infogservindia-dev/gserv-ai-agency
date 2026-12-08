/**
 * Workflow runner (Phase 3) — server-only automation rules.
 *
 * SERVER ONLY — never import this file from a client component.
 * Rules live in public.workflows: when a trigger event happens
 * (new_lead / new_booking / new_enquiry), each enabled rule for that
 * trigger runs its action and one public.workflow_runs row records
 * the outcome (Success/Failed) with the triggering payload.
 *
 * Rules NEVER throw: every failure is caught per workflow and recorded
 * as a Failed run. Workflows NEVER send an email — the
 * create_email_draft action only creates a Draft for an admin to
 * review, approve and send from the admin dashboard.
 */

import { generateAiText } from "@/lib/ai";
import { getSupabaseServiceClient } from "@/lib/supabase";
import type { SupabaseClient } from "@supabase/supabase-js";
import type {
  WorkflowAction,
  WorkflowRule,
  WorkflowTrigger,
} from "@/lib/admin";

export type WorkflowTriggerEvent = WorkflowTrigger;

type ActionOutcome = {
  ok: boolean;
  detail: string;
  error?: string;
};

function asText(v: unknown): string {
  return typeof v === "string" ? v.trim() : "";
}

function triggerLabel(trigger: WorkflowTrigger): string {
  if (trigger === "new_lead") return "new lead";
  if (trigger === "new_booking") return "new booking";
  return "new enquiry";
}

/**
 * Split AI email output into subject + body. The AI is asked to put
 * the subject on the first line as "Subject: ..."; if it does not,
 * the fallback subject is used and the whole text becomes the body.
 * Subject is capped at 200 chars, body at 5000.
 */
export function parseEmailDraftText(
  text: string,
  fallbackSubject: string
): { subject: string; body: string } {
  const trimmed = text.trim();
  const lines = trimmed.split("\n");
  const first = (lines[0] ?? "").trim();
  const match = first.match(/^subject:\s*(.+)$/i);
  if (match) {
    return {
      subject: match[1].trim().slice(0, 200),
      body: lines.slice(1).join("\n").trim().slice(0, 5000),
    };
  }
  return { subject: fallbackSubject.slice(0, 200), body: trimmed.slice(0, 5000) };
}

/**
 * Split AI social output into caption + hashtags. The AI is asked to
 * end with a line starting "Hashtags:"; if it does not, any #tags in
 * the text are pulled out into the hashtags field. Caption is capped
 * at 1000 chars, hashtags at 300.
 */
export function parseSocialDraftText(text: string): { caption: string; hashtags: string } {
  const trimmed = text.trim();
  const lines = trimmed.split("\n");
  const tagLineIdx = lines.findIndex((l) => /^hashtags:\s*/i.test(l.trim()));
  if (tagLineIdx >= 0) {
    const hashtags = lines[tagLineIdx].trim().replace(/^hashtags:\s*/i, "").trim();
    const caption = [...lines.slice(0, tagLineIdx), ...lines.slice(tagLineIdx + 1)]
      .join("\n")
      .trim();
    return { caption: caption.slice(0, 1000), hashtags: hashtags.slice(0, 300) };
  }
  const tags = trimmed.match(/#[\w-]+/g) ?? [];
  const caption = trimmed
    .replace(/#[\w-]+/g, "")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
  return { caption: caption.slice(0, 1000), hashtags: tags.join(" ").slice(0, 300) };
}

async function insertRun(
  supabase: SupabaseClient,
  workflowId: string | null,
  trigger: WorkflowTrigger,
  outcome: ActionOutcome,
  payload: Record<string, unknown>
): Promise<Record<string, unknown> | null> {
  const { data, error } = await supabase
    .from("workflow_runs")
    .insert({
      business_id: "gserv-ai",
      workflow_id: workflowId,
      trigger_event: trigger,
      status: outcome.ok ? "Success" : "Failed",
      detail: outcome.detail,
      error: outcome.error ?? "",
      payload,
    })
    .select("*")
    .single();
  if (error) {
    console.error("GServ AI workflow run insert failed", error.message);
    return null;
  }
  return (data ?? null) as Record<string, unknown> | null;
}

/**
 * Execute one workflow rule's action. Throws on failure — the caller
 * catches it and records a Failed run (and for create_email_draft an
 * AI failure means NO draft is created).
 */
async function executeAction(
  supabase: SupabaseClient,
  rule: WorkflowRule,
  trigger: WorkflowTrigger,
  payload: Record<string, unknown>
): Promise<ActionOutcome> {
  const action = rule.action as WorkflowAction;

  if (action === "create_email_draft") {
    const name = asText(payload.name ?? payload.customerName);
    const business = asText(payload.business_name ?? payload.businessName);
    const service = asText(
      payload.interested_service ?? payload.interestedService ?? payload.service
    );
    const who = [name, business].filter(Boolean).join(" — ") || "a new contact";
    const topic = service ? `Follow-up: ${service}` : `Follow-up: ${triggerLabel(trigger)}`;
    const systemPrompt =
      "You are an assistant for GServ AI, an AI automation agency in India. " +
      "Draft a short professional follow-up email for a business. " +
      "Reply with the subject line on the first line as 'Subject: ...' " +
      "followed by the email body. Keep the email under 200 words, " +
      "friendly and professional. Do not invent prices, discounts or promises.";
    const userPrompt =
      `Draft a follow-up email for ${who}` +
      (service ? ` who is interested in ${service}` : "") +
      ` after a ${triggerLabel(trigger)} on the GServ AI website.`;

    // If AI fails (not configured, provider error), this throws and
    // the caller records a Failed run — no draft is created.
    const result = await generateAiText({
      purpose: "email",
      systemPrompt,
      userPrompt,
    });
    const { subject, body } = parseEmailDraftText(result.text, topic);
    const { error } = await supabase.from("email_drafts").insert({
      business_id: "gserv-ai",
      subject,
      body,
      audience: who,
      topic,
      status: "Draft",
    });
    if (error) throw new Error(`Could not save the email draft: ${error.message}`);
    return { ok: true, detail: `Draft created: ${subject}` };
  }

  if (action === "mark_lead_contacted") {
    if (trigger !== "new_lead") {
      return { ok: false, detail: "no lead to update" };
    }
    const leadId = asText(payload.leadId);
    if (!leadId) {
      return { ok: false, detail: "no lead to update" };
    }
    const { data, error } = await supabase
      .from("leads")
      .update({ status: "Contacted" })
      .eq("id", leadId)
      .select("id")
      .single();
    if (error || !data) {
      return {
        ok: false,
        detail: "no lead to update",
        error: error?.message ?? "Lead not found.",
      };
    }
    return { ok: true, detail: "Lead marked as Contacted" };
  }

  return { ok: false, detail: "Unknown workflow action", error: `Unknown action: ${action}` };
}

/**
 * Run every enabled workflow for a trigger event. Best-effort by
 * design: it NEVER throws, and a failure in one rule never stops the
 * others — each outcome is recorded as a workflow_runs row.
 */
export async function runWorkflows(
  trigger: WorkflowTrigger,
  payload: Record<string, unknown>
): Promise<void> {
  try {
    const supabase = getSupabaseServiceClient();
    const { data: rules, error } = await supabase
      .from("workflows")
      .select("*")
      .eq("trigger", trigger)
      .eq("enabled", true)
      .order("created_at", { ascending: true });
    if (error) {
      console.error("GServ AI workflows load failed", error.message);
      return;
    }
    for (const rule of (rules ?? []) as WorkflowRule[]) {
      try {
        const outcome = await executeAction(supabase, rule, trigger, payload);
        await insertRun(supabase, rule.id, trigger, outcome, payload);
      } catch (err) {
        const message = err instanceof Error ? err.message : "Workflow failed";
        console.error("GServ AI workflow failed", { workflow: rule.id, error: message });
        try {
          await insertRun(
            supabase,
            rule.id,
            trigger,
            { ok: false, detail: "", error: message },
            payload
          );
        } catch {
          // Recording the failure must never throw either.
        }
      }
    }
  } catch (err) {
    console.error("GServ AI workflows failed", err instanceof Error ? err.message : err);
  }
}

/**
 * Re-execute a recorded workflow run's action with its stored payload.
 * Inserts a NEW workflow_runs row recording the retry outcome and
 * returns it; the old row is never mutated. Throws if the original
 * run cannot be found or the retry outcome cannot be recorded.
 */
export async function retryWorkflowRun(
  runId: string
): Promise<Record<string, unknown>> {
  const supabase = getSupabaseServiceClient();
  const { data: run, error: runError } = await supabase
    .from("workflow_runs")
    .select("*")
    .eq("id", runId)
    .single();
  if (runError || !run) {
    throw new Error("Workflow run not found.");
  }
  const payload =
    run.payload && typeof run.payload === "object"
      ? (run.payload as Record<string, unknown>)
      : {};
  const trigger = run.trigger_event as WorkflowTrigger;

  const { data: rule, error: ruleError } = await supabase
    .from("workflows")
    .select("*")
    .eq("id", run.workflow_id)
    .single();
  if (ruleError || !rule) {
    const failed = await insertRun(
      supabase,
      run.workflow_id ?? null,
      trigger,
      { ok: false, detail: "", error: "Workflow no longer exists." },
      payload
    );
    if (!failed) throw new Error("Could not record the retry outcome.");
    return failed;
  }
  if (!rule.enabled) {
    const failed = await insertRun(
      supabase,
      rule.id,
      trigger,
      { ok: false, detail: "", error: "Workflow is disabled." },
      payload
    );
    if (!failed) throw new Error("Could not record the retry outcome.");
    return failed;
  }

  let outcome: ActionOutcome;
  try {
    outcome = await executeAction(supabase, rule as WorkflowRule, trigger, payload);
  } catch (err) {
    outcome = {
      ok: false,
      detail: "",
      error: err instanceof Error ? err.message : "Workflow failed",
    };
  }
  const recorded = await insertRun(supabase, rule.id, trigger, outcome, payload);
  if (!recorded) throw new Error("Could not record the retry outcome.");
  return recorded;
}
