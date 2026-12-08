import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase-server";
import { getAdminSession } from "@/lib/admin-server";
import { getClientIp, isAiRateLimited } from "@/lib/rate-limit";
import { sendDraftEmail } from "@/lib/email";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

type RouteContext = { params: Promise<{ id: string }> };

/**
 * POST /api/admin/email-drafts/[id]/send — send an approved draft (Phase 3).
 * Body: { approved: true, to: string }
 * Refuses (409) unless approved === true AND the draft status is
 * "Approved". Sends ONLY to the single address in `to` after validating
 * it is a real email address. On success the draft becomes Sent with
 * the Resend id; on failure it becomes Failed with the error and the
 * route answers 502. Rate-limited: 10 / 10 min per IP.
 */
export async function POST(request: Request, { params }: RouteContext) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ ok: false, error: "Not signed in." }, { status: 401 });
  }
  const { id } = await params;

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

  const to = typeof body.to === "string" ? body.to.trim() : "";
  if (!EMAIL_RE.test(to) || to.length > 150) {
    return NextResponse.json({ ok: false, error: "Please enter a valid email address to send to." }, { status: 400 });
  }

  let supabase;
  try {
    supabase = await createSupabaseServerClient();
  } catch {
    return NextResponse.json({ ok: false, error: "Supabase is not configured yet." }, { status: 503 });
  }

  const { data: draft, error: fetchError } = await supabase
    .from("email_drafts")
    .select("*")
    .eq("id", id)
    .single();
  if (fetchError || !draft) {
    return NextResponse.json({ ok: false, error: "Draft not found." }, { status: 404 });
  }

  if (body.approved !== true || draft.status !== "Approved") {
    return NextResponse.json(
      { ok: false, error: "Only an approved draft can be sent. Approve it first." },
      { status: 409 }
    );
  }

  const result = await sendDraftEmail({
    to,
    subject: draft.subject,
    body: draft.body,
  });

  if (result.sent) {
    const { data, error } = await supabase
      .from("email_drafts")
      .update({ status: "Sent", sent_to: to, resend_id: result.id, error: "" })
      .eq("id", id)
      .select("*")
      .single();
    if (error || !data) {
      console.error("GServ AI email draft sent-status update failed", error?.message);
      return NextResponse.json(
        { ok: false, error: "The email was sent, but the draft status could not be updated." },
        { status: 500 }
      );
    }
    return NextResponse.json({ ok: true, draft: data, resend_id: result.id });
  }

  const sendError =
    result.reason === "not-configured"
      ? "Email sending is not configured yet (Resend key missing)."
      : result.error ?? "Email sending failed.";
  const { data, error } = await supabase
    .from("email_drafts")
    .update({ status: "Failed", sent_to: to, error: sendError })
    .eq("id", id)
    .select("*")
    .single();
  if (error || !data) {
    console.error("GServ AI email draft failed-status update failed", error?.message);
  }
  return NextResponse.json(
    { ok: false, error: sendError, draft: data ?? undefined },
    { status: 502 }
  );
}
