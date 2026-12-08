import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase-server";
import { getAdminSession } from "@/lib/admin-server";
import { getClientIp, isAiRateLimited } from "@/lib/rate-limit";
import { isValidSocialDraftStatus } from "@/lib/admin";

function clean(v: unknown): string {
  return typeof v === "string" ? v.trim().replace(/\s+/g, " ") : "";
}

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

type RouteContext = { params: Promise<{ id: string }> };

/**
 * PATCH /api/admin/social-drafts/[id] — edit a social draft (Phase 3).
 * Body: { caption?, hashtags?, scheduled_date?, status? }
 * Caption/hashtags/scheduled_date can be edited while Draft or
 * Scheduled. Status moves: Draft -> Scheduled (only with a
 * scheduled_date, in the body or already set) and Scheduled -> Draft.
 * Anything else returns 409. Rate-limited: 10 / 10 min per IP.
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

  const hasCaption = body.caption !== undefined;
  const hasHashtags = body.hashtags !== undefined;
  const hasDate = body.scheduled_date !== undefined;
  const hasStatus = body.status !== undefined;
  if (!hasCaption && !hasHashtags && !hasDate && !hasStatus) {
    return NextResponse.json({ ok: false, error: "Nothing to update." }, { status: 400 });
  }

  const caption = hasCaption ? clean(body.caption) : undefined;
  const hashtags = hasHashtags ? clean(body.hashtags) : undefined;
  const scheduledDate =
    hasDate && body.scheduled_date !== null ? clean(body.scheduled_date) : null;
  const status = hasStatus ? body.status : undefined;

  if (hasCaption && (caption!.length < 1 || caption!.length > 1000)) {
    return NextResponse.json({ ok: false, error: "Caption must be 1–1000 characters." }, { status: 400 });
  }
  if (hasHashtags && hashtags!.length > 300) {
    return NextResponse.json({ ok: false, error: "Hashtags must be under 300 characters." }, { status: 400 });
  }
  if (hasDate && scheduledDate !== null && !DATE_RE.test(scheduledDate)) {
    return NextResponse.json({ ok: false, error: "Scheduled date must be YYYY-MM-DD." }, { status: 400 });
  }
  if (hasStatus && !isValidSocialDraftStatus(status)) {
    return NextResponse.json({ ok: false, error: "Invalid status." }, { status: 400 });
  }

  let supabase;
  try {
    supabase = await createSupabaseServerClient();
  } catch {
    return NextResponse.json({ ok: false, error: "Supabase is not configured yet." }, { status: 503 });
  }

  const { data: existing, error: fetchError } = await supabase
    .from("social_drafts")
    .select("id, status, scheduled_date")
    .eq("id", id)
    .single();
  if (fetchError || !existing) {
    return NextResponse.json({ ok: false, error: "Draft not found." }, { status: 404 });
  }

  if (hasStatus) {
    const from = existing.status;
    const to = status as string;
    const scheduledOk = to === "Scheduled" && (scheduledDate ?? existing.scheduled_date);
    const allowed =
      (from === "Draft" && to === "Scheduled" && Boolean(scheduledOk)) ||
      (from === "Scheduled" && to === "Draft");
    if (!allowed) {
      return NextResponse.json(
        { ok: false, error: "That status change is not allowed. Draft can be scheduled (with a date) and Scheduled can go back to Draft." },
        { status: 409 }
      );
    }
  }
  if ((hasCaption || hasHashtags || hasDate) && existing.status !== "Draft" && existing.status !== "Scheduled") {
    return NextResponse.json(
      { ok: false, error: "Only a Draft or Scheduled post can be edited." },
      { status: 409 }
    );
  }

  const updates: Record<string, unknown> = {};
  if (hasCaption) updates.caption = caption;
  if (hasHashtags) updates.hashtags = hashtags;
  if (hasDate) updates.scheduled_date = scheduledDate;
  if (hasStatus) updates.status = status;

  const { data, error } = await supabase
    .from("social_drafts")
    .update(updates)
    .eq("id", id)
    .select("*")
    .single();
  if (error || !data) {
    console.error("GServ AI social draft update failed", error?.message);
    return NextResponse.json({ ok: false, error: "Could not update the draft." }, { status: 500 });
  }
  return NextResponse.json({ ok: true, draft: data });
}

/**
 * DELETE /api/admin/social-drafts/[id] — soft-delete a social draft
 * (Phase 3). Sets status to "Deleted"; the row is never hard-deleted.
 * An already-deleted draft returns 409.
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
    .from("social_drafts")
    .select("id, status")
    .eq("id", id)
    .single();
  if (fetchError || !existing) {
    return NextResponse.json({ ok: false, error: "Draft not found." }, { status: 404 });
  }
  if (existing.status === "Deleted") {
    return NextResponse.json({ ok: false, error: "Draft is already deleted." }, { status: 409 });
  }

  const { data, error } = await supabase
    .from("social_drafts")
    .update({ status: "Deleted" })
    .eq("id", id)
    .select("*")
    .single();
  if (error || !data) {
    console.error("GServ AI social draft delete failed", error?.message);
    return NextResponse.json({ ok: false, error: "Could not delete the draft." }, { status: 500 });
  }
  return NextResponse.json({ ok: true, draft: data });
}
