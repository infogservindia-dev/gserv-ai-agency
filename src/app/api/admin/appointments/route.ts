import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase-server";
import { getAdminSession } from "@/lib/admin-server";
import { isValidAppointmentStatus } from "@/lib/admin";

/**
 * GET /api/admin/appointments — admin-only appointment listing (Phase 2).
 * Query params: status, page, limit.
 * Reads go through the admin's own Supabase session (RLS applies).
 * Returns { ok, appointments, total, page, pageSize }.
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

  if (status && !isValidAppointmentStatus(status)) {
    return NextResponse.json({ ok: false, error: "Invalid status filter." }, { status: 400 });
  }

  let supabase;
  try {
    supabase = await createSupabaseServerClient();
  } catch {
    return NextResponse.json({ ok: false, error: "Supabase is not configured yet." }, { status: 503 });
  }

  let query = supabase
    .from("appointments")
    .select("*", { count: "exact" })
    .order("slot_date", { ascending: true })
    .order("slot_time", { ascending: true });
  if (status) query = query.eq("status", status);

  const from = (page - 1) * limit;
  const { data, error, count } = await query.range(from, from + limit - 1);
  if (error) {
    console.error("GServ AI admin appointments list failed", error.message);
    return NextResponse.json({ ok: false, error: "Could not load appointments." }, { status: 500 });
  }
  return NextResponse.json({ ok: true, appointments: data ?? [], total: count ?? 0, page, pageSize: limit });
}
