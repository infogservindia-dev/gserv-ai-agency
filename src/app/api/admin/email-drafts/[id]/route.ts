import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase-server";
import { getSupabaseServiceClient } from "@/lib/supabase";
import { getAdminSession } from "@/lib/admin-server";
import { getClientIp, isAiRateLimited } from "@/lib/rate-limit";
import { isValidEmailDraftStatus } from "@/lib/admin";

function clean(v: unknown): string {
  return typeof v === "string" ? v.trim().replace(/\s+/g, " ") : "";
}

type RouteContext = { params: Promise<{ id: string }> };

/**
 * PATCH /api/admin/email-drafts/[id] — edit an email draft (Phase 3).
 * Body: { subject?, body?, status? }
 * Subject/body can only be edited while the draft is still "Draft".
 * Status may only move Draft -> Approved here (sending is a separate
 * route; Sent/Failed are set by the send route only).
 * Rate-limited: 10 / 10 min per IP.
 */
export async function PATCH(request: Request, { params }: RouteContext) {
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

  const hasSubject = body.subject !== undefined;
  const hasBody = body.body !== undefined;
  const hasStatus = body.status !== undefined;
  if (!hasSubject && !hasBody && !hasStatus) {
    return NextResponse.json({ ok: false, error: "Nothing to update." }, { status: 400 });
  }

  const subject = hasSubject ? clean(body.subject) : undefined;
  const draftBody = hasBody ? clean(body.body) : undefined;
  const status = hasStatus ? body.status : undefined;

  if (hasSubject && (subject!.length < 1 || subject!.length > 200)) {
    return NextResponse.json({ ok: false, error: "Subject must be 1–200 characters." }, { status: 400 });
  }
  if (hasBody && (draftBody!.length < 1 || draftBody!.length > 5000)) {
    return NextResponse.json({ ok: false, error: "Body must be 1–5000 characters." }, { status: 400 });
  }
  if (hasStatus && !isValidEmailDraftStatus(status)) {
    return NextResponse.json({ ok: false, error: "Invalid status." }, { status: 400 });
  }

  let supabase;
  try {
    supabase = await createSupabaseServerClient();
  } catch {
    return NextResponse.json({ ok: false, error: "Supabase is not configured yet." }, { status: 503 });
  }

  const { data: existing, error: fetchError } = await supabase
    .from("email_drafts")
    .select("id, status")
    .eq("id", id)
    .single();
  if (fetchError || !existing) {
    return NextResponse.json({ ok: false, error: "Draft not found." }, { status: 404 });
  }

  // Status may only move Draft -> Approved here.
  if (hasStatus) {
    if (status !== "Approved" || existing.status !== "Draft") {
      return NextResponse.json(
        { ok: false, error: "Only a Draft can be approved." },
        { status: 409 }
      );
    }
  }
  // Subject/body can only be edited while still a Draft.
  if ((hasSubject || hasBody) && existing.status !== "Draft") {
    return NextResponse.json(
      { ok: false, error: "Only a Draft can be edited." },
      { status: 409 }
    );
  }

  const updates: Record<string, unknown> = {};
  if (hasSubject) updates.subject = subject;
  if (hasBody) updates.body = draftBody;
  if (hasStatus) updates.status = status;

  const { data, error } = await supabase
    .from("email_drafts")
    .update(updates)
    .eq("id", id)
    .select("*")
    .single();
  if (error || !data) {
    console.error("GServ AI email draft update failed", error?.message);
    return NextResponse.json({ ok: false, error: "Could not update the draft." }, { status: 500 });
  }
  return NextResponse.json({ ok: true, draft: data });
}

/**
 * DELETE /api/admin/email-drafts/[id] — delete a Draft only (Phase 3).
 * Non-draft rows (Approved/Sent/Failed) are kept for the audit trail.
 * The migration has no DELETE policy by design, so the row is removed
 * with the service client after the admin session + Draft checks above.
 */
export async function DELETE(_request: Request, { params }: RouteContext) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ ok: false, error: "Not signed in." }, { status: 401 });
  }
  const { id } = await params;

  let supabase;
  try {
    supabase = await createSupabaseServerClient();
  } catch {
    return NextResponse.json({ ok: false, error: "Supabase is not configured yet." }, { status: 503 });
  }

  const { data: existing, error: fetchError } = await supabase
    .from("email_drafts")
    .select("id, status")
    .eq("id", id)
    .single();
  if (fetchError || !existing) {
    return NextResponse.json({ ok: false, error: "Draft not found." }, { status: 404 });
  }
  if (existing.status !== "Draft") {
    return NextResponse.json(
      { ok: false, error: "Only a Draft can be deleted." },
      { status: 409 }
    );
  }

  const service = getSupabaseServiceClient();
  const { error } = await service.from("email_drafts").delete().eq("id", id);
  if (error) {
    console.error("GServ AI email draft delete failed", error.message);
    return NextResponse.json({ ok: false, error: "Could not delete the draft." }, { status: 500 });
  }
  return NextResponse.json({ ok: true, deleted: true });
}
