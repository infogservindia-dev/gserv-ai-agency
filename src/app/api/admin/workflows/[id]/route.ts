import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase-server";
import { getSupabaseServiceClient } from "@/lib/supabase";
import { getAdminSession } from "@/lib/admin-server";
import { getClientIp, isAiRateLimited } from "@/lib/rate-limit";

function clean(v: unknown): string {
  return typeof v === "string" ? v.trim().replace(/\s+/g, " ") : "";
}

type RouteContext = { params: Promise<{ id: string }> };

/**
 * PATCH /api/admin/workflows/[id] — edit a workflow rule (Phase 3).
 * Body: { name?, enabled? }
 * Trigger and action are immutable — sending either returns 400.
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

  if (body.trigger !== undefined || body.action !== undefined) {
    return NextResponse.json(
      { ok: false, error: "Trigger and action cannot be changed. Create a new workflow instead." },
      { status: 400 }
    );
  }

  const hasName = body.name !== undefined;
  const hasEnabled = body.enabled !== undefined;
  if (!hasName && !hasEnabled) {
    return NextResponse.json({ ok: false, error: "Nothing to update." }, { status: 400 });
  }

  const name = hasName ? clean(body.name) : undefined;
  if (hasName && (name!.length < 2 || name!.length > 100)) {
    return NextResponse.json({ ok: false, error: "Name must be 2–100 characters." }, { status: 400 });
  }
  if (hasEnabled && typeof body.enabled !== "boolean") {
    return NextResponse.json({ ok: false, error: "Enabled must be true or false." }, { status: 400 });
  }

  let supabase;
  try {
    supabase = await createSupabaseServerClient();
  } catch {
    return NextResponse.json({ ok: false, error: "Supabase is not configured yet." }, { status: 503 });
  }

  const updates: Record<string, unknown> = {};
  if (hasName) updates.name = name;
  if (hasEnabled) updates.enabled = body.enabled;

  const { data, error } = await supabase
    .from("workflows")
    .update(updates)
    .eq("id", id)
    .select("*")
    .single();
  if (error || !data) {
    console.error("GServ AI workflow update failed", error?.message);
    return NextResponse.json({ ok: false, error: "Workflow not found." }, { status: 404 });
  }
  return NextResponse.json({ ok: true, workflow: data });
}

/**
 * DELETE /api/admin/workflows/[id] — hard-delete a workflow rule (Phase 3).
 * Only allowed when NO workflow_runs exist for the rule — otherwise 409
 * (the runs are the audit trail). The migration has no DELETE policy by
 * design, so the row is removed with the service client after the admin
 * session + runs checks above.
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
    .from("workflows")
    .select("id")
    .eq("id", id)
    .single();
  if (fetchError || !existing) {
    return NextResponse.json({ ok: false, error: "Workflow not found." }, { status: 404 });
  }

  const { count, error: runsError } = await supabase
    .from("workflow_runs")
    .select("id", { count: "exact", head: true })
    .eq("workflow_id", id);
  if (runsError) {
    console.error("GServ AI workflow runs check failed", runsError.message);
    return NextResponse.json({ ok: false, error: "Could not check workflow runs." }, { status: 500 });
  }
  if ((count ?? 0) > 0) {
    return NextResponse.json(
      { ok: false, error: "This workflow has recorded runs and cannot be deleted. Disable it instead." },
      { status: 409 }
    );
  }

  const service = getSupabaseServiceClient();
  const { error } = await service.from("workflows").delete().eq("id", id);
  if (error) {
    console.error("GServ AI workflow delete failed", error.message);
    return NextResponse.json({ ok: false, error: "Could not delete the workflow." }, { status: 500 });
  }
  return NextResponse.json({ ok: true, deleted: true });
}
