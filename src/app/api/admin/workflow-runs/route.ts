import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase-server";
import { getAdminSession } from "@/lib/admin-server";
import { getClientIp, isAiRateLimited } from "@/lib/rate-limit";
import { retryWorkflowRun } from "@/lib/workflows";
import { isValidWorkflowRunStatus } from "@/lib/admin";

/**
 * GET /api/admin/workflow-runs — admin-only workflow run listing (Phase 3).
 * Query params: workflow_id, status, page, limit.
 * Reads go through the admin's own Supabase session (RLS applies).
 * Returns { ok, runs, total, page, pageSize }.
 */
export async function GET(request: Request) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ ok: false, error: "Not signed in." }, { status: 401 });
  }

  const url = new URL(request.url);
  const workflowId = url.searchParams.get("workflow_id") ?? "";
  const status = url.searchParams.get("status") ?? "";
  const page = Math.max(1, Number(url.searchParams.get("page") ?? "1") || 1);
  const limit = Math.min(50, Math.max(1, Number(url.searchParams.get("limit") ?? "20") || 20));

  if (status && !isValidWorkflowRunStatus(status)) {
    return NextResponse.json({ ok: false, error: "Invalid status filter." }, { status: 400 });
  }

  let supabase;
  try {
    supabase = await createSupabaseServerClient();
  } catch {
    return NextResponse.json({ ok: false, error: "Supabase is not configured yet." }, { status: 503 });
  }

  let query = supabase
    .from("workflow_runs")
    .select("*", { count: "exact" })
    .order("created_at", { ascending: false });
  if (workflowId) query = query.eq("workflow_id", workflowId);
  if (status) query = query.eq("status", status);

  const from = (page - 1) * limit;
  const { data, error, count } = await query.range(from, from + limit - 1);
  if (error) {
    console.error("GServ AI admin workflow runs list failed", error.message);
    return NextResponse.json({ ok: false, error: "Could not load workflow runs." }, { status: 500 });
  }
  return NextResponse.json({ ok: true, runs: data ?? [], total: count ?? 0, page, pageSize: limit });
}

/**
 * POST /api/admin/workflow-runs — retry a workflow run (Phase 3).
 * Body: { runId, action: "retry" }
 * Re-executes that run's workflow action with its stored payload and
 * inserts a NEW run row recording the retry outcome; the old row is
 * never mutated. Rate-limited: 10 / 10 min per IP.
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

  const runId = typeof body.runId === "string" ? body.runId.trim() : "";
  if (!runId) {
    return NextResponse.json({ ok: false, error: "Please give a run id." }, { status: 400 });
  }
  if (body.action !== "retry") {
    return NextResponse.json({ ok: false, error: "Invalid action. Only 'retry' is supported." }, { status: 400 });
  }

  try {
    const run = await retryWorkflowRun(runId);
    const ok = run.status === "Success";
    return NextResponse.json({
      ok,
      run,
      ...(ok ? {} : { error: (run.error as string) || "Retry failed." }),
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Retry failed";
    console.error("GServ AI workflow retry failed", message);
    if (message === "Workflow run not found.") {
      return NextResponse.json({ ok: false, error: message }, { status: 404 });
    }
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}
