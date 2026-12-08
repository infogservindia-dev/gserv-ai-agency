import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase-server";
import { getAdminSession } from "@/lib/admin-server";
import { getClientIp, isAiRateLimited } from "@/lib/rate-limit";
import { generateAiText } from "@/lib/ai";
import { parseEmailDraftText } from "@/lib/workflows";
import { isValidEmailDraftStatus } from "@/lib/admin";

function clean(v: unknown): string {
  return typeof v === "string" ? v.trim().replace(/\s+/g, " ") : "";
}

/**
 * GET /api/admin/email-drafts — admin-only email draft listing (Phase 3).
 * Query params: status, page, limit.
 * Reads go through the admin's own Supabase session (RLS applies).
 * Returns { ok, drafts, total, page, pageSize }.
 */
export async function GET(request: Request) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ ok: false, error: "Not signed in." }, { status: 401 });
  }

  const url = new URL(request.url);
  const status = url.searchParams.get("status") ?? "";
  const page = Math.max(1, Number(url.searchParams.get("page") ?? "1") || 1);
  const limit = Math.min(50, Math.max(1, Number(url.searchParams.get("limit") ?? "20") || 20));

  if (status && !isValidEmailDraftStatus(status)) {
    return NextResponse.json({ ok: false, error: "Invalid status filter." }, { status: 400 });
  }

  let supabase;
  try {
    supabase = await createSupabaseServerClient();
  } catch {
    return NextResponse.json({ ok: false, error: "Supabase is not configured yet." }, { status: 503 });
  }

  let query = supabase
    .from("email_drafts")
    .select("*", { count: "exact" })
    .order("created_at", { ascending: false });
  if (status) query = query.eq("status", status);

  const from = (page - 1) * limit;
  const { data, error, count } = await query.range(from, from + limit - 1);
  if (error) {
    console.error("GServ AI admin email drafts list failed", error.message);
    return NextResponse.json({ ok: false, error: "Could not load email drafts." }, { status: 500 });
  }
  return NextResponse.json({ ok: true, drafts: data ?? [], total: count ?? 0, page, pageSize: limit });
}

/**
 * POST /api/admin/email-drafts — generate an AI email draft (Phase 3).
 * Body: { topic (2–200 chars, required), audience? (≤200) }
 * The draft is saved with status "Draft" — nothing is sent.
 * If AI is not configured, returns 503 and NO draft is invented.
 * Rate-limited: 10 / 10 min per IP.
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

  const topic = clean(body.topic);
  const audience = clean(body.audience);
  if (topic.length < 2 || topic.length > 200) {
    return NextResponse.json({ ok: false, error: "Please enter a topic of up to 200 characters." }, { status: 400 });
  }
  if (audience.length > 200) {
    return NextResponse.json({ ok: false, error: "Audience is too long." }, { status: 400 });
  }

  let result;
  try {
    result = await generateAiText({
      purpose: "email",
      systemPrompt:
        "You are an assistant for GServ AI, an AI automation agency in India. " +
        "Draft a short professional email for a business. " +
        "Reply with the subject line on the first line as 'Subject: ...' " +
        "followed by the email body. Keep the email under 200 words, " +
        "friendly and professional. Do not invent prices, discounts or promises.",
      userPrompt:
        `Draft a follow-up email about: ${topic}.` +
        (audience ? ` The audience is: ${audience}.` : ""),
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "AI request failed";
    console.error("GServ AI email draft generation failed", message);
    if (message === "AI is not configured") {
      return NextResponse.json(
        { ok: false, error: "AI is not configured yet, so no draft can be generated. Please set up the AI provider first." },
        { status: 503 }
      );
    }
    return NextResponse.json(
      { ok: false, error: "The AI service could not generate a draft. Please try again." },
      { status: 502 }
    );
  }

  const { subject, body: draftBody } = parseEmailDraftText(result.text, topic);

  let supabase;
  try {
    supabase = await createSupabaseServerClient();
  } catch {
    return NextResponse.json({ ok: false, error: "Supabase is not configured yet." }, { status: 503 });
  }

  const { data, error } = await supabase
    .from("email_drafts")
    .insert({
      business_id: "gserv-ai",
      subject,
      body: draftBody,
      audience,
      topic,
      status: "Draft",
    })
    .select("*")
    .single();
  if (error || !data) {
    console.error("GServ AI email draft insert failed", error?.message);
    return NextResponse.json({ ok: false, error: "Could not save the draft." }, { status: 500 });
  }
  return NextResponse.json({ ok: true, draft: data });
}
