import { NextResponse } from "next/server";
import { getSupabaseServiceClient, isSupabaseConfigured } from "@/lib/supabase";
import { getClientIp, isAiRateLimited, normaliseMobile } from "@/lib/rate-limit";
import { getAdminSession } from "@/lib/admin-server";
import { createSupabaseServerClient } from "@/lib/supabase-server";
import { runWorkflows } from "@/lib/workflows";
import { isValidLeadStatus } from "@/lib/admin";

function clean(v: unknown): string {
  return typeof v === "string" ? v.trim().replace(/\s+/g, " ") : "";
}

function publicLead(row: Record<string, unknown>) {
  return {
    id: row.id,
    name: row.name,
    business_name: row.business_name,
    interested_service: row.interested_service,
    status: row.status,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

/**
 * POST /api/leads — capture a real lead from the /live-demo Lead tab.
 * Body: { name (2–100 chars, required), phone (10–15 digits, required),
 *         business_name? (≤150), interested_service? (≤100),
 *         source? (≤50), businessId? }
 * Stored in public.leads when Supabase is configured (mode "live");
 * otherwise a clearly-labelled simulated lead is returned (mode "demo",
 * stored: false) and nothing is persisted.
 * Duplicate guard: same phone submitted within 10 minutes → 409.
 * Rate-limited: 10 / 10 min per IP.
 */
export async function POST(request: Request) {
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid request. Please try again." }, { status: 400 });
  }

  if (isAiRateLimited(getClientIp(request))) {
    return NextResponse.json(
      { ok: false, error: "Too many submissions right now. Please wait a few minutes and try again." },
      { status: 429 }
    );
  }

  const name = clean(body.name);
  const phone = normaliseMobile(clean(body.phone));
  const businessName = clean(body.business_name);
  const interestedService = clean(body.interested_service);
  const source = clean(body.source) || "Live Demo";
  const businessId = typeof body.businessId === "string" ? body.businessId.trim().slice(0, 64) : "gserv-ai";

  if (name.length < 2 || name.length > 100) {
    return NextResponse.json({ ok: false, error: "Please enter your name." }, { status: 400 });
  }
  if (phone.length < 10 || phone.length > 15) {
    return NextResponse.json({ ok: false, error: "Please enter a valid phone number." }, { status: 400 });
  }
  if (businessName.length > 150) {
    return NextResponse.json({ ok: false, error: "Business name is too long." }, { status: 400 });
  }
  if (interestedService.length > 100) {
    return NextResponse.json({ ok: false, error: "Service name is too long." }, { status: 400 });
  }
  if (source.length > 50) {
    return NextResponse.json({ ok: false, error: "Source is too long." }, { status: 400 });
  }

  // Demo mode (no database configured): simulated lead, clearly labelled.
  if (!isSupabaseConfigured()) {
    const demoId = `demo-${Date.now().toString(36)}-${Math.floor(Math.random() * 10000)}`;
    return NextResponse.json({
      ok: true,
      mode: "demo",
      stored: false,
      lead: {
        id: demoId,
        name,
        business_name: businessName,
        interested_service: interestedService,
        status: "New",
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      },
    });
  }

  try {
    const supabase = getSupabaseServiceClient();

    // Duplicate guard: same phone within the last 10 minutes.
    const tenMinAgo = new Date(Date.now() - 10 * 60 * 1000).toISOString();
    const { data: recent } = await supabase
      .from("leads")
      .select("id")
      .eq("phone", phone)
      .gte("created_at", tenMinAgo)
      .limit(1);
    if (recent && recent.length > 0) {
      return NextResponse.json(
        { ok: false, error: "We already have your details from a few minutes ago — our team will get in touch." },
        { status: 409 }
      );
    }

    const { data, error } = await supabase
      .from("leads")
      .insert({
        business_id: businessId,
        name,
        phone,
        business_name: businessName,
        interested_service: interestedService,
        source,
        status: "New",
      })
      .select("id, name, business_name, interested_service, status, created_at, updated_at")
      .single();
    if (error || !data) {
      console.error("GServ AI lead insert failed", error?.message);
      return NextResponse.json(
        { ok: false, error: "We could not save your details. Please try again." },
        { status: 500 }
      );
    }
    // Phase 3 — workflow hooks (best-effort): a workflow failure must
    // never change this response.
    try {
      await runWorkflows("new_lead", {
        leadId: data.id,
        name,
        phone,
        business_name: businessName,
        interested_service: interestedService,
      });
    } catch (err) {
      console.error("GServ AI lead workflows failed", err);
    }
    return NextResponse.json({ ok: true, mode: "live", stored: true, lead: publicLead(data) });
  } catch (err) {
    console.error("GServ AI lead insert failed", err);
    return NextResponse.json(
      { ok: false, error: "We could not save your details. Please try again." },
      { status: 500 }
    );
  }
}

/**
 * GET /api/leads — admin-only lead listing.
 * Query params: status, page, limit. Requires an admin session.
 * Returns { ok, leads, total, page, pageSize }.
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

  if (status && !isValidLeadStatus(status)) {
    return NextResponse.json({ ok: false, error: "Invalid status filter." }, { status: 400 });
  }

  let supabase;
  try {
    supabase = await createSupabaseServerClient();
  } catch {
    return NextResponse.json({ ok: false, error: "Supabase is not configured yet." }, { status: 503 });
  }

  let query = supabase
    .from("leads")
    .select("*", { count: "exact" })
    .order("created_at", { ascending: false });
  if (status) query = query.eq("status", status);

  const from = (page - 1) * limit;
  const { data, error, count } = await query.range(from, from + limit - 1);
  if (error) {
    console.error("GServ AI admin leads list failed", error.message);
    return NextResponse.json({ ok: false, error: "Could not load leads." }, { status: 500 });
  }
  return NextResponse.json({ ok: true, leads: data ?? [], total: count ?? 0, page, pageSize: limit });
}
