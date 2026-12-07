import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase-server";
import { getAdminSession } from "@/lib/admin-server";
import { isValidTicketStatus } from "@/lib/admin";

/**
 * GET /api/admin/tickets — admin-only support-ticket listing (Phase 2).
 * Query params: status, page, limit.
 * Reads go through the admin's own Supabase session (RLS applies).
 * Returns { ok, tickets, total, page, pageSize }.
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

  if (status && !isValidTicketStatus(status)) {
    return NextResponse.json({ ok: false, error: "Invalid status filter." }, { status: 400 });
  }

  let supabase;
  try {
    supabase = await createSupabaseServerClient();
  } catch {
    return NextResponse.json({ ok: false, error: "Supabase is not configured yet." }, { status: 503 });
  }

  let query = supabase
    .from("support_tickets")
    .select("*", { count: "exact" })
    .order("created_at", { ascending: false });
  if (status) query = query.eq("status", status);

  const from = (page - 1) * limit;
  const { data, error, count } = await query.range(from, from + limit - 1);
  if (error) {
    console.error("GServ AI admin tickets list failed", error.message);
    return NextResponse.json({ ok: false, error: "Could not load tickets." }, { status: 500 });
  }
  return NextResponse.json({ ok: true, tickets: data ?? [], total: count ?? 0, page, pageSize: limit });
}
