import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase-server";
import { getAdminSession } from "@/lib/admin-server";
import { isValidLeadStatus } from "@/lib/admin";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * PATCH /api/admin/leads/[id] — admin-only status update (Phase 2).
 * Body: { status } — one of New / Contacted / Qualified / Converted / Lost.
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
    return NextResponse.json({ ok: false, error: "Invalid lead id." }, { status: 400 });
  }

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid request." }, { status: 400 });
  }

  if (!isValidLeadStatus(body.status)) {
    return NextResponse.json({ ok: false, error: "Invalid status." }, { status: 400 });
  }

  let supabase;
  try {
    supabase = await createSupabaseServerClient();
  } catch {
    return NextResponse.json({ ok: false, error: "Supabase is not configured yet." }, { status: 503 });
  }

  const { data, error } = await supabase
    .from("leads")
    .update({ status: body.status })
    .eq("id", id)
    .select()
    .single();

  if (error) {
    console.error("GServ AI admin lead update failed", error.message);
    return NextResponse.json({ ok: false, error: "Could not update the lead." }, { status: 500 });
  }
  return NextResponse.json({ ok: true, lead: data });
}
