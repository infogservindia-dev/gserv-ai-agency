import { NextResponse } from "next/server";
import { getSupabaseServiceClient, isSupabaseConfigured } from "@/lib/supabase";
import { getClientIp, isAiRateLimited } from "@/lib/rate-limit";
import { runWorkflows } from "@/lib/workflows";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const REFERENCE_RE = /^GSERV-[A-Z0-9]{6}$/;

export const BOOKING_SERVICES = ["Free demo call", "Free trial class", "Business consultation"] as const;
export const BOOKING_SLOTS = ["9:00 AM", "11:00 AM", "2:00 PM", "4:00 PM", "6:00 PM"] as const;

function clean(v: unknown): string {
  return typeof v === "string" ? v.trim().replace(/\s+/g, " ") : "";
}

/** Reference like GSERV-K7M2P9 — unambiguous letters/digits only. */
function makeReference(): string {
  const chars = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
  let suffix = "";
  for (let i = 0; i < 6; i++) {
    suffix += chars[Math.floor(Math.random() * chars.length)];
  }
  return `GSERV-${suffix}`;
}

function publicAppointment(row: Record<string, unknown>) {
  // A visitor looking up their own booking needs the details, but
  // never the contact fields — those stay admin-only.
  return {
    id: row.id,
    reference: row.reference,
    name: row.name,
    service: row.service,
    slot_date: row.slot_date,
    slot_time: row.slot_time,
    status: row.status,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

function isWithinBookingWindow(slotDate: string): boolean {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const max = new Date(today);
  max.setDate(today.getDate() + 7);
  const d = new Date(`${slotDate}T00:00:00`);
  return !Number.isNaN(d.getTime()) && d >= today && d <= max;
}

/**
 * POST /api/appointments — book a real appointment from the /live-demo
 * Appointment Booking tab.
 * Body: { name (2–100, required), email (valid, required),
 *         phone? (≤20), service (one of the booking services),
 *         slot_date (YYYY-MM-DD, today to +7 days), slot_time (one of
 *         the booking slots), businessId? }
 * Stored in public.appointments when Supabase is configured (mode
 * "live"); otherwise a clearly-labelled simulated booking is returned
 * (mode "demo", stored: false) and nothing is persisted.
 * A second booking for the same business + date + time while the first
 * is still Booked is rejected with 409 — the database's partial unique
 * index enforces the same rule, so the check and the insert agree.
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
      { ok: false, error: "Too many bookings right now. Please wait a few minutes and try again." },
      { status: 429 }
    );
  }

  const name = clean(body.name);
  const email = clean(body.email);
  const phone = clean(body.phone).replace(/\s+/g, "");
  const service = clean(body.service);
  const slotDate = clean(body.slot_date);
  const slotTime = clean(body.slot_time);
  const businessId = typeof body.businessId === "string" ? body.businessId.trim().slice(0, 64) : "gserv-ai";

  if (name.length < 2 || name.length > 100) {
    return NextResponse.json({ ok: false, error: "Please enter your name." }, { status: 400 });
  }
  if (!EMAIL_RE.test(email) || email.length > 150) {
    return NextResponse.json({ ok: false, error: "Please enter a valid email address." }, { status: 400 });
  }
  if (phone && phone.length > 20) {
    return NextResponse.json({ ok: false, error: "Phone number is too long." }, { status: 400 });
  }
  if (!(BOOKING_SERVICES as readonly string[]).includes(service)) {
    return NextResponse.json({ ok: false, error: "Please pick a service." }, { status: 400 });
  }
  if (!DATE_RE.test(slotDate) || !isWithinBookingWindow(slotDate)) {
    return NextResponse.json(
      { ok: false, error: "Please pick a date within the next 7 days." },
      { status: 400 }
    );
  }
  if (!(BOOKING_SLOTS as readonly string[]).includes(slotTime)) {
    return NextResponse.json({ ok: false, error: "Please pick a time slot." }, { status: 400 });
  }

  // Demo mode (no database configured): simulated booking, clearly labelled.
  if (!isSupabaseConfigured()) {
    return NextResponse.json({
      ok: true,
      mode: "demo",
      stored: false,
      appointment: {
        id: `demo-${Date.now().toString(36)}`,
        reference: `GSERV-${Math.floor(1000 + Math.random() * 9000)}`,
        name,
        service,
        slot_date: slotDate,
        slot_time: slotTime,
        status: "Booked",
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      },
    });
  }

  try {
    const supabase = getSupabaseServiceClient();

    // Slot-conflict check: a live booking already holds this slot.
    const { data: clash } = await supabase
      .from("appointments")
      .select("id")
      .eq("business_id", businessId)
      .eq("slot_date", slotDate)
      .eq("slot_time", slotTime)
      .eq("status", "Booked")
      .limit(1);
    if (clash && clash.length > 0) {
      return NextResponse.json(
        { ok: false, error: "That time slot is already booked. Please pick another slot." },
        { status: 409 }
      );
    }

    const { data, error } = await supabase
      .from("appointments")
      .insert({
        business_id: businessId,
        reference: makeReference(),
        name,
        phone: phone || null,
        email,
        service,
        slot_date: slotDate,
        slot_time: slotTime,
        status: "Booked",
      })
      .select("id, reference, name, service, slot_date, slot_time, status, created_at, updated_at")
      .single();
    if (error || !data) {
      // 23505 = the partial unique index caught a race: two visitors
      // booked the same slot at the same moment.
      if (error?.code === "23505") {
        return NextResponse.json(
          { ok: false, error: "That time slot was just booked by someone else. Please pick another slot." },
          { status: 409 }
        );
      }
      console.error("GServ AI appointment insert failed", error?.message);
      return NextResponse.json(
        { ok: false, error: "We could not save your booking. Please try again." },
        { status: 500 }
      );
    }
    // Phase 3 — workflow hooks (best-effort): a workflow failure must
    // never change this response.
    try {
      await runWorkflows("new_booking", {
        appointmentId: data.id,
        reference: data.reference,
        name,
        email,
        service,
        slot_date: data.slot_date,
        slot_time: data.slot_time,
      });
    } catch (err) {
      console.error("GServ AI booking workflows failed", err);
    }
    return NextResponse.json({ ok: true, mode: "live", stored: true, appointment: publicAppointment(data) });
  } catch (err) {
    console.error("GServ AI appointment insert failed", err);
    return NextResponse.json(
      { ok: false, error: "We could not save your booking. Please try again." },
      { status: 500 }
    );
  }
}

/**
 * GET /api/appointments — two public read-only uses:
 *   ?date=YYYY-MM-DD → booked slot times for that date
 *     ({ ok, booked: ["9:00 AM", ...] }) so the booking form can show
 *     real availability. Only times are returned — no personal data.
 *   ?reference=GSERV-XXXXXX → the booking's own details (no phone or
 *     email) so a visitor can check their booking's status.
 */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const date = (url.searchParams.get("date") ?? "").trim();
  const reference = (url.searchParams.get("reference") ?? "").trim().toUpperCase();

  if (date) {
    if (!DATE_RE.test(date)) {
      return NextResponse.json({ ok: false, error: "Invalid date." }, { status: 400 });
    }
    if (!isSupabaseConfigured()) {
      return NextResponse.json({ ok: true, mode: "demo", booked: [] });
    }
    try {
      const supabase = getSupabaseServiceClient();
      const { data, error } = await supabase
        .from("appointments")
        .select("slot_time")
        .eq("business_id", "gserv-ai")
        .eq("slot_date", date)
        .eq("status", "Booked");
      if (error) {
        console.error("GServ AI appointment availability failed", error.message);
        return NextResponse.json({ ok: false, error: "Could not load availability." }, { status: 500 });
      }
      return NextResponse.json({ ok: true, mode: "live", booked: (data ?? []).map((r) => r.slot_time) });
    } catch (err) {
      console.error("GServ AI appointment availability failed", err);
      return NextResponse.json({ ok: false, error: "Could not load availability." }, { status: 500 });
    }
  }

  if (reference) {
    if (!REFERENCE_RE.test(reference)) {
      return NextResponse.json({ ok: false, error: "Invalid booking reference." }, { status: 400 });
    }
    if (!isSupabaseConfigured()) {
      return NextResponse.json({ ok: false, error: "Bookings are in demo mode — nothing is stored yet." }, { status: 404 });
    }
    try {
      const supabase = getSupabaseServiceClient();
      const { data, error } = await supabase
        .from("appointments")
        .select("id, reference, name, service, slot_date, slot_time, status, created_at, updated_at")
        .eq("reference", reference)
        .single();
      if (error || !data) {
        return NextResponse.json({ ok: false, error: "Booking not found." }, { status: 404 });
      }
      return NextResponse.json({ ok: true, mode: "live", appointment: publicAppointment(data) });
    } catch (err) {
      console.error("GServ AI appointment lookup failed", err);
      return NextResponse.json({ ok: false, error: "Could not load the booking. Please try again." }, { status: 500 });
    }
  }

  return NextResponse.json({ ok: false, error: "Give a date or a booking reference." }, { status: 400 });
}

/**
 * PATCH /api/appointments — cancel a booking by its reference.
 * Body: { reference: "GSERV-XXXXXX", action: "cancel" }
 * Only a booking that is still Booked can be cancelled; anything else
 * returns 409. Visitors cancel their own booking here; admin status
 * changes happen in the admin dashboard, not here.
 */
export async function PATCH(request: Request) {
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid request." }, { status: 400 });
  }
  const reference = typeof body.reference === "string" ? body.reference.trim().toUpperCase() : "";
  if (!REFERENCE_RE.test(reference)) {
    return NextResponse.json({ ok: false, error: "Invalid booking reference." }, { status: 400 });
  }
  if (body.action !== "cancel") {
    return NextResponse.json({ ok: false, error: "Invalid action." }, { status: 400 });
  }
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ ok: false, error: "Bookings are in demo mode — nothing is stored yet." }, { status: 404 });
  }
  try {
    const supabase = getSupabaseServiceClient();
    const { data, error } = await supabase
      .from("appointments")
      .update({ status: "Cancelled" })
      .eq("reference", reference)
      .eq("status", "Booked")
      .select("id, reference, name, service, slot_date, slot_time, status, created_at, updated_at")
      .single();
    if (error || !data) {
      return NextResponse.json(
        { ok: false, error: "That booking cannot be cancelled — it may already be cancelled or completed." },
        { status: 409 }
      );
    }
    return NextResponse.json({ ok: true, mode: "live", appointment: publicAppointment(data) });
  } catch (err) {
    console.error("GServ AI appointment cancel failed", err);
    return NextResponse.json({ ok: false, error: "Could not cancel the booking. Please try again." }, { status: 500 });
  }
}
