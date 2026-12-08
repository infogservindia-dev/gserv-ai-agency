import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase-server";
import { getAdminSession } from "@/lib/admin-server";
import { getClientIp, isAiRateLimited } from "@/lib/rate-limit";
import {
  isValidWorkflowAction,
  isValidWorkflowTrigger,
} from "@/lib/admin";

function clean(v: unknown): string {
  return typeof v === "string" ? v.trim().replace(/\s+/g, " ") : "";
}

/**
 * GET /api/admin/workflows — admin-only workflow rule listing (Phase 3).
 * Query params: page, limit.
 * Reads go through the admin's own Supabase session (RLS applies).
 * Returns { ok, workflows, total, page, pageSize }.
 */
export async function GET(request: Request) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ ok: false, error: "Not signed in." }, { status: 401 });
  }

  const url = new URL(request.url);
  const page = Math.max(1, Number(url.searchParams.get("page") ?? "1") || 1);
  const limit = Math.min(50, Math.max(1, Number(url.searchParams.get("limit") ?? "20") || 20));

  let supabase;
  try {
    supabase = await createSupabaseServerClient();
  } catch {
    return NextResponse.json({ ok: false, error: "Supabase is not configured yet." }, { status: 503 });
  }

  const from = (page - 1) * limit;
  const { data, error, count } = await supabase
    .from("workflows")
    .select("*", { count: "exact" })
    .order("created_at", { ascending: false })
    .range(from, from + limit - 1);
  if (error) {
    console.error("GServ AI admin workflows list failed", error.message);
    return NextResponse.json({ ok: false, error: "Could not load workflows." }, { status: 500 });
  }
  return NextResponse.json({ ok: true, workflows: data ?? [], total: count ?? 0, page, pageSize: limit });
}

/**
 * POST /api/admin/workflows — create a workflow rule (Phase 3).
 * Body: { name (2–100 chars, required),
 *         trigger (new_lead|new_booking|new_enquiry, required),
 *         action (create_email_draft|mark_lead_contacted, required) }
 * New rules start enabled. Rate-limited: 10 / 10 min per IP.
 */
export async function POST(request: Request) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ ok: false, error: "Not signed in." }, { status: 401 });
  }

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid request. Please try again." }, { status: 400 });
  }

  if (isAiRateLimited(getClientIp(request))) {
    return NextResponse.json(
      { ok: false, error: "Too many requests right now. Please wait a few minutes and try again." },
      { status: 429 }
    );
  }

  const name = clean(body.name);
  const trigger = body.trigger;
  const action = body.action;
  if (name.length < 2 || name.length > 100) {
    return NextResponse.json({ ok: false, error: "Please enter a name of 2–100 characters." }, { status: 400 });
  }
  if (!isValidWorkflowTrigger(trigger)) {
    return NextResponse.json(
      { ok: false, error: "Invalid trigger. Use new_lead, new_booking or new_enquiry." },
      { status: 400 }
    );
  }
  if (!isValidWorkflowAction(action)) {
    return NextResponse.json(
      { ok: false, error: "Invalid action. Use create_email_draft or mark_lead_contacted." },
      { status: 400 }
    );
  }

  let supabase;
  try {
    supabase = await createSupabaseServerClient();
  } catch {
    return NextResponse.json({ ok: false, error: "Supabase is not configured yet." }, { status: 503 });
  }

  const { data, error } = await supabase
    .from("workflows")
    .insert({
      business_id: "gserv-ai",
      name,
      trigger,
      action,
      enabled: true,
    })
    .select("*")
    .single();
  if (error || !data) {
    console.error("GServ AI workflow insert failed", error?.message);
    return NextResponse.json({ ok: false, error: "Could not save the workflow." }, { status: 500 });
  }
  return NextResponse.json({ ok: true, workflow: data });
}
