import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase-server";
import { getAdminSession } from "@/lib/admin-server";
import { isValidEnquiryStatus } from "@/lib/admin";
import { BUSINESS_TYPES, SERVICE_OPTIONS } from "@/lib/data";

/**
 * GET /api/admin/enquiries — admin-only enquiry listing (Phase 4).
 * Query params: q (text search), status, business_type, service, page, limit.
 * Reads go through the admin's own Supabase session (RLS applies).
 * Returns { ok, enquiries, total, page, pageSize }.
 */
export async function GET(request: Request) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ ok: false, error: "Not signed in." }, { status: 401 });
  }

  const url = new URL(request.url);
  const q = (url.searchParams.get("q") ?? "").trim().slice(0, 100);
  const status = url.searchParams.get("status") ?? "";
  const businessType = url.searchParams.get("business_type") ?? "";
  const service = url.searchParams.get("service") ?? "";
  const page = Math.max(1, Number(url.searchParams.get("page") ?? "1") || 1);
  const limit = Math.min(50, Math.max(1, Number(url.searchParams.get("limit") ?? "20") || 20));

  let supabase;
  try {
    supabase = await createSupabaseServerClient();
  } catch {
    return NextResponse.json(
      { ok: false, error: "Supabase is not configured yet." },
      { status: 503 }
    );
  }

  let query = supabase
    .from("enquiries")
    .select("*", { count: "exact" })
    .order("created_at", { ascending: false });

  if (status && isValidEnquiryStatus(status)) query = query.eq("status", status);
  if (status && !isValidEnquiryStatus(status)) {
    return NextResponse.json({ ok: false, error: "Invalid status filter." }, { status: 400 });
  }
  if (businessType) {
    if (!BUSINESS_TYPES.includes(businessType)) {
      return NextResponse.json({ ok: false, error: "Invalid business type filter." }, { status: 400 });
    }
    query = query.eq("business_type", businessType);
  }
  if (service) {
    if (!SERVICE_OPTIONS.includes(service)) {
      return NextResponse.json({ ok: false, error: "Invalid service filter." }, { status: 400 });
    }
    query = query.eq("interested_service", service);
  }
  if (q) {
    // Escape PostgREST or() separators and LIKE wildcards in the search text.
    const safe = q.replace(/[%_,\\]/g, "");
    if (safe) {
      const like = `%${safe}%`;
      query = query.or(
        `customer_name.ilike.${like},business_name.ilike.${like},email.ilike.${like},mobile_number.ilike.${like},message.ilike.${like}`
      );
    }
  }

  const from = (page - 1) * limit;
  const { data, error, count } = await query.range(from, from + limit - 1);
  if (error) {
    console.error("GServ AI admin enquiries list failed", error.message);
    return NextResponse.json({ ok: false, error: "Could not load enquiries." }, { status: 500 });
  }
  return NextResponse.json({ ok: true, enquiries: data ?? [], total: count ?? 0, page, pageSize: limit });
}
