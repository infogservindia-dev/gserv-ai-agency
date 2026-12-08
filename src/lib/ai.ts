/**
 * Secure server-side AI integration layer (Phase 1).
 *
 * SERVER ONLY — never import this file from a client component.
 * API keys come only from environment variables (never hardcoded,
 * never sent to the browser):
 *   AI_PROVIDER — "openai" | "gemini" | "none" (default "none")
 *   AI_API_KEY  — provider API key (server-only env var)
 *   AI_MODEL    — optional model override
 *   OPENAI_BASE_URL — optional OpenAI-compatible base URL (for
 *                     compatible providers; defaults to api.openai.com)
 *
 * Providers are called with plain fetch — no new paid SDKs.
 *   - "openai": OpenAI-compatible chat completions endpoint.
 *   - "gemini": Google Gemini generateContent endpoint.
 *   - "none" (or missing key): DEMO MODE — the caller gets the canned
 *     demo reply instead. The frontend keeps working and the mode badge
 *     shows DEMO MODE. Never pretend live AI is connected.
 *
 * Usage logging: every call is logged to the server console and, on a
 * best-effort basis, to the ai_usage_logs table (service-role insert).
 * Logging must NEVER fail the reply.
 */

import { buildSystemPrompt, getBusiness, type BusinessProfile } from "@/lib/business";
import { whatsappReply } from "@/lib/demo-replies";
import { getSupabaseServiceClient, isSupabaseConfigured } from "@/lib/supabase";

export type AiMode = "whatsapp" | "support" | "email" | "social";
// "email" | "social" are server-internal only (AI drafting for Phase 3).
// The public /api/ai/chat route still validates mode whatsapp|support
// only — see src/app/api/ai/chat/route.ts isValidMode().
export type AiProvider = "openai" | "gemini" | "none";

export type AiStatus = {
  configured: boolean;
  provider: AiProvider;
  model: string | null;
  mode: "live" | "demo";
};

export type AiChatMessage = { role: "user" | "assistant"; content: string };

export type AiChatResult = {
  mode: "live" | "demo";
  reply: string;
  provider: AiProvider;
};

export type AiUsageEntry = {
  at: string;
  businessId: string;
  mode: AiMode;
  provider: AiProvider;
  ok: boolean;
  promptChars: number;
  replyChars: number;
  error?: string;
};

/** In-memory usage log (per server instance, capped). */
const usageLog: AiUsageEntry[] = [];
export function getAiUsageLog(): AiUsageEntry[] {
  return [...usageLog].reverse();
}

function getProvider(): AiProvider {
  const raw = (process.env.AI_PROVIDER ?? "none").trim().toLowerCase();
  if (raw === "openai" || raw === "gemini") return raw;
  return "none";
}

function defaultModel(provider: AiProvider): string {
  if (provider === "openai") return "gpt-4o-mini";
  if (provider === "gemini") return "gemini-2.0-flash";
  return "";
}

export function getAiStatus(): AiStatus {
  const provider = getProvider();
  const apiKey = process.env.AI_API_KEY?.trim() ?? "";
  const configured = provider !== "none" && apiKey.length > 0;
  return {
    configured,
    provider,
    model: configured ? process.env.AI_MODEL?.trim() || defaultModel(provider) : null,
    mode: configured ? "live" : "demo",
  };
}

export function isAiConfigured(): boolean {
  return getAiStatus().configured;
}

async function logUsage(entry: AiUsageEntry): Promise<void> {
  usageLog.push(entry);
  if (usageLog.length > 100) usageLog.splice(0, usageLog.length - 100);
  console.log("GServ AI usage", {
    mode: entry.mode,
    provider: entry.provider,
    ok: entry.ok,
    promptChars: entry.promptChars,
    replyChars: entry.replyChars,
    ...(entry.error ? { error: entry.error } : {}),
  });
  // Best-effort Supabase insert — never fail the reply if the table
  // does not exist yet (migration 0004 not run) or Supabase is down.
  if (!isSupabaseConfigured()) return;
  try {
    const supabase = getSupabaseServiceClient();
    const insert = supabase.from("ai_usage_logs").insert({
      business_id: entry.businessId,
      mode: entry.mode,
      provider: entry.provider,
      prompt_chars: entry.promptChars,
      reply_chars: entry.replyChars,
      ok: entry.ok,
      error: entry.error ?? null,
    });
    // Bound the wait so a slow database never delays the reply.
    await Promise.race([
      insert,
      new Promise((resolve) => setTimeout(resolve, 1500)),
    ]);
  } catch {
    // Logging failure is silent by design.
  }
}

async function callOpenAI(
  model: string,
  systemPrompt: string,
  history: AiChatMessage[],
  message: string,
  timeoutMs: number
): Promise<string> {
  const base = (process.env.OPENAI_BASE_URL?.trim() || "https://api.openai.com/v1").replace(/\/$/, "");
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(`${base}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${process.env.AI_API_KEY}`,
      },
      body: JSON.stringify({
        model,
        messages: [
          { role: "system", content: systemPrompt },
          ...history.map((m) => ({ role: m.role, content: m.content })),
          { role: "user", content: message },
        ],
        temperature: 0.7,
        max_tokens: 400,
      }),
      signal: controller.signal,
    });
    if (!res.ok) {
      const text = await res.text().catch(() => "");
      throw new Error(`AI provider returned ${res.status}${text ? `: ${text.slice(0, 200)}` : ""}`);
    }
    const data = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const reply = data.choices?.[0]?.message?.content?.trim();
    if (!reply) throw new Error("AI provider returned an empty reply");
    return reply;
  } finally {
    clearTimeout(timer);
  }
}

async function callGemini(
  model: string,
  systemPrompt: string,
  history: AiChatMessage[],
  message: string,
  timeoutMs: number
): Promise<string> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(process.env.AI_API_KEY ?? "")}`;
    const contents = [
      ...history.map((m) => ({
        role: m.role === "assistant" ? "model" : "user",
        parts: [{ text: m.content }],
      })),
      { role: "user", parts: [{ text: message }] },
    ];
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        system_instruction: { parts: [{ text: systemPrompt }] },
        contents,
        generationConfig: { temperature: 0.7, maxOutputTokens: 400 },
      }),
      signal: controller.signal,
    });
    if (!res.ok) {
      const text = await res.text().catch(() => "");
      throw new Error(`AI provider returned ${res.status}${text ? `: ${text.slice(0, 200)}` : ""}`);
    }
    const data = (await res.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    const reply = data.candidates?.[0]?.content?.parts?.map((p) => p.text ?? "").join("").trim();
    if (!reply) throw new Error("AI provider returned an empty reply");
    return reply;
  } finally {
    clearTimeout(timer);
  }
}

export type AiTextResult = {
  mode: "live" | "demo";
  text: string;
  provider: AiProvider;
};

/**
 * Generate draft text (email or social caption) with live AI.
 *
 * Unlike generateAiReply, this NEVER returns canned demo text: when no
 * provider/key is configured it throws Error("AI is not configured"),
 * and the caller decides the fallback (the admin draft routes answer
 * 503). On a provider failure it also throws, after logging the failure.
 * Usage is logged with the purpose ("email" | "social") as the mode.
 */
export async function generateAiText(args: {
  purpose: "email" | "social";
  systemPrompt: string;
  userPrompt: string;
  businessId?: string;
}): Promise<AiTextResult> {
  const businessId = args.businessId?.trim() || "gserv-ai";
  const status = getAiStatus();

  if (!status.configured) {
    await logUsage({
      at: new Date().toISOString(),
      businessId,
      mode: args.purpose,
      provider: "none",
      ok: false,
      promptChars: args.userPrompt.length,
      replyChars: 0,
      error: "AI is not configured",
    });
    throw new Error("AI is not configured");
  }

  const model = status.model ?? defaultModel(status.provider);
  try {
    const text =
      status.provider === "gemini"
        ? await callGemini(model, args.systemPrompt, [], args.userPrompt, 8000)
        : await callOpenAI(model, args.systemPrompt, [], args.userPrompt, 8000);
    await logUsage({
      at: new Date().toISOString(),
      businessId,
      mode: args.purpose,
      provider: status.provider,
      ok: true,
      promptChars: args.userPrompt.length,
      replyChars: text.length,
    });
    return { mode: "live", text, provider: status.provider };
  } catch (err) {
    const errorMsg = err instanceof Error ? err.message : "AI request failed";
    await logUsage({
      at: new Date().toISOString(),
      businessId,
      mode: args.purpose,
      provider: status.provider,
      ok: false,
      promptChars: args.userPrompt.length,
      replyChars: 0,
      error: errorMsg,
    });
    throw err;
  }
}

export async function generateAiReply(args: {
  // Chat only: "whatsapp" | "support" (the /api/ai/chat route validates
  // this). The wider AiMode ("email" | "social") is for generateAiText
  // usage logging only and never reaches buildSystemPrompt.
  mode: "whatsapp" | "support";
  businessId?: string;
  message: string;
  history?: AiChatMessage[];
}): Promise<AiChatResult> {
  const business: BusinessProfile = getBusiness(args.businessId);
  const history = (args.history ?? []).slice(-10);
  const status = getAiStatus();

  if (!status.configured) {
    const reply = whatsappReply(args.message);
    await logUsage({
      at: new Date().toISOString(),
      businessId: business.businessId,
      mode: args.mode,
      provider: "none",
      ok: true,
      promptChars: args.message.length,
      replyChars: reply.length,
    });
    return { mode: "demo", reply, provider: "none" };
  }

  const model = status.model ?? defaultModel(status.provider);
  const systemPrompt = buildSystemPrompt(business, args.mode);
  try {
    const reply =
      status.provider === "gemini"
        ? await callGemini(model, systemPrompt, history, args.message, 8000)
        : await callOpenAI(model, systemPrompt, history, args.message, 8000);
    await logUsage({
      at: new Date().toISOString(),
      businessId: business.businessId,
      mode: args.mode,
      provider: status.provider,
      ok: true,
      promptChars: args.message.length,
      replyChars: reply.length,
    });
    return { mode: "live", reply, provider: status.provider };
  } catch (err) {
    const errorMsg = err instanceof Error ? err.message : "AI request failed";
    await logUsage({
      at: new Date().toISOString(),
      businessId: business.businessId,
      mode: args.mode,
      provider: status.provider,
      ok: false,
      promptChars: args.message.length,
      replyChars: 0,
      error: errorMsg,
    });
    throw err;
  }
}
