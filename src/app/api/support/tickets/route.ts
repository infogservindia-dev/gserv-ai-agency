import { NextResponse } from "next/server";
import { getSupabaseServiceClient, isSupabaseConfigured } from "@/lib/supabase";
import { getClientIp, isAiRateLimited } from "@/lib/rate-limit";
import { isAiConfigured } from "@/lib/ai";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export type TicketStatus = "Open" | "Escalated" | "Resolved";

const TICKET_STATUSES: TicketStatus[] = ["Open", "Escalated", "Resolved"];

function clean(v: unknown): string {
  return typeof v === "string" ? v.trim().replace(/\s+/g, " ") : "";
}

function publicTicket(row: Record<string, unknown>) {
  // Only expose what a visitor needs to track their own ticket.
  // Customer email is never returned by the lookup endpoint.
  return {
    id: row.id,
    issue: row.issue,
    status: row.status,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

/**
 * POST /api/support/tickets — create a real support ticket.
 * Body: { issue (≤1000 chars, required), name? (≤100), email? (valid if given),
 *         businessId? }
 * Stored in public.support_tickets when Supabase is configured
 * (mode "live"); otherwise a clearly-labelled simulated ticket is
 * returned (mode "demo", stored: false) and nothing is persisted.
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
      { ok: false, error: "Too many tickets right now. Please wait a few minutes and try again." },
      { status: 429 }
    );
  }

  const issue = clean(body.issue);
  const name = clean(body.name);
  const email = clean(body.email);
  const businessId = typeof body.businessId === "string" ? body.businessId.trim().slice(0, 64) : "gserv-ai";

  if (issue.length < 2 || issue.length > 1000) {
    return NextResponse.json(
      { ok: false, error: "Please describe your issue (up to 1,000 characters)." },
      { status: 400 }
    );
  }
  if (name.length > 100) {
    return NextResponse.json({ ok: false, error: "Your name is too long." }, { status: 400 });
  }
  if (email && (!EMAIL_RE.test(email) || email.length > 150)) {
    return NextResponse.json({ ok: false, error: "Please enter a valid email address." }, { status: 400 });
  }

  // Demo mode (no database configured): simulated ticket, clearly labelled.
  if (!isSupabaseConfigured()) {
    const demoId = `demo-${Date.now().toString(36)}-${Math.floor(Math.random() * 10000)}`;
    return NextResponse.json({
      ok: true,
      mode: "demo",
      stored: false,
      ticket: {
        id: demoId,
        issue,
        status: "Open",
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      },
    });
  }

  try {
    const supabase = getSupabaseServiceClient();
    const { data, error } = await supabase
      .from("support_tickets")
      .insert({
        business_id: businessId,
        customer_name: name || null,
        customer_email: email || null,
        issue,
        status: "Open",
      })
      .select("id, issue, status, created_at, updated_at")
      .single();
    if (error || !data) {
      console.error("GServ AI ticket insert failed", error?.message);
      return NextResponse.json(
        { ok: false, error: "We could not create your ticket. Please try again." },
        { status: 500 }
      );
    }
    return NextResponse.json({ ok: true, mode: "live", stored: true, ticket: publicTicket(data) });
  } catch (err) {
    console.error("GServ AI ticket insert failed", err);
    return NextResponse.json(
      { ok: false, error: "We could not create your ticket. Please try again." },
      { status: 500 }
    );
  }
}

/**
 * GET /api/support/tickets?id=<uuid> — read back a ticket's status.
 * Only the ticket's own fields are returned (no customer email).
 */
export async function GET(request: Request) {
  const id = new URL(request.url).searchParams.get("id") ?? "";
  if (!UUID_RE.test(id)) {
    return NextResponse.json({ ok: false, error: "Invalid ticket ID." }, { status: 400 });
  }
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ ok: false, error: "Tickets are in demo mode — nothing is stored yet." }, { status: 404 });
  }
  try {
    const supabase = getSupabaseServiceClient();
    const { data, error } = await supabase
      .from("support_tickets")
      .select("id, issue, status, created_at, updated_at")
      .eq("id", id)
      .single();
    if (error || !data) {
      return NextResponse.json({ ok: false, error: "Ticket not found." }, { status: 404 });
    }
    return NextResponse.json({ ok: true, mode: "live", ticket: publicTicket(data) });
  } catch (err) {
    console.error("GServ AI ticket lookup failed", err);
    return NextResponse.json({ ok: false, error: "Could not load the ticket. Please try again." }, { status: 500 });
  }
}

/**
 * PATCH /api/support/tickets — update a ticket's status.
 * Body: { id: uuid, status: "Escalated" | "Resolved" }
 * Visitors may only escalate or resolve their own ticket (by ID);
 * status "Open" cannot be set this way. Admin status changes happen
 * in the admin dashboard, not here.
 */
export async function PATCH(request: Request) {
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid request. Please try again." }, { status: 400 });
  }
  const id = typeof body.id === "string" ? body.id.trim() : "";
  const status = body.status;
  if (!UUID_RE.test(id)) {
    return NextResponse.json({ ok: false, error: "Invalid ticket ID." }, { status: 400 });
  }
  if (status !== "Escalated" && status !== "Resolved") {
    return NextResponse.json({ ok: false, error: "Invalid status change." }, { status: 400 });
  }
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ ok: false, error: "Tickets are in demo mode — nothing is stored yet." }, { status: 404 });
  }
  try {
    const supabase = getSupabaseServiceClient();
    const { data, error } = await supabase
      .from("support_tickets")
      .update({ status })
      .eq("id", id)
      .select("id, issue, status, created_at, updated_at")
      .single();
    if (error || !data) {
      return NextResponse.json({ ok: false, error: "Ticket not found." }, { status: 404 });
    }
    return NextResponse.json({ ok: true, mode: "live", ticket: publicTicket(data) });
  } catch (err) {
    console.error("GServ AI ticket update failed", err);
    return NextResponse.json({ ok: false, error: "Could not update the ticket. Please try again." }, { status: 500 });
  }
}
