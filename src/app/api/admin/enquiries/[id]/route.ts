import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase-server";
import { getAdminSession } from "@/lib/admin-server";
import { isValidEnquiryStatus } from "@/lib/admin";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * PATCH /api/admin/enquiries/[id] — admin-only update (Phase 4).
 * Body: { status?, internal_notes? } — at least one field required.
 * Status must be one of New / Contacted / Demo Scheduled / Interested /
 * Converted / Lost. Notes are capped at 2,000 characters.
 * Updates go through the admin's own Supabase session (RLS applies).
 * The updated_at column is bumped by the database trigger.
 */
export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ ok: false, error: "Not signed in." }, { status: 401 });
  }

  const { id } = await params;
  if (!UUID_RE.test(id)) {
    return NextResponse.json({ ok: false, error: "Invalid enquiry id." }, { status: 400 });
  }

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid request." }, { status: 400 });
  }

  const updates: { status?: string; internal_notes?: string } = {};
  if (body.status !== undefined) {
    if (!isValidEnquiryStatus(body.status)) {
      return NextResponse.json({ ok: false, error: "Invalid status." }, { status: 400 });
    }
    updates.status = body.status;
  }
  if (body.internal_notes !== undefined) {
    if (typeof body.internal_notes !== "string" || body.internal_notes.length > 2000) {
      return NextResponse.json({ ok: false, error: "Notes must be under 2,000 characters." }, { status: 400 });
    }
    updates.internal_notes = body.internal_notes.trim();
  }
  if (Object.keys(updates).length === 0) {
    return NextResponse.json({ ok: false, error: "Nothing to update." }, { status: 400 });
  }

  let supabase;
  try {
    supabase = await createSupabaseServerClient();
  } catch {
    return NextResponse.json({ ok: false, error: "Supabase is not configured yet." }, { status: 503 });
  }

  const { data, error } = await supabase
    .from("enquiries")
    .update(updates)
    .eq("id", id)
    .select()
    .single();

  if (error) {
    console.error("GServ AI admin enquiry update failed", error.message);
    return NextResponse.json({ ok: false, error: "Could not update the enquiry." }, { status: 500 });
  }
  return NextResponse.json({ ok: true, enquiry: data });
}
