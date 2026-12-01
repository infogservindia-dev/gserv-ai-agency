import { NextResponse } from "next/server";
import { BUSINESS_TYPES, SERVICE_OPTIONS } from "@/lib/data";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
// Indian mobile: 10 digits starting 6-9, optional +91 / 91 / 0 prefix
const MOBILE_RE = /^(?:\+?91|0)?[6-9]\d{9}$/;

function clean(v: unknown): string {
  return typeof v === "string" ? v.trim().replace(/\s+/g, " ") : "";
}

export async function POST(request: Request) {
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid request. Please try again." }, { status: 400 });
  }

  // Honeypot: bots fill this hidden field; real users never see it.
  if (clean(body.website)) {
    return NextResponse.json({ ok: true, message: "Enquiry received." });
  }

  const name = clean(body.name);
  const businessName = clean(body.businessName);
  const mobile = clean(body.mobile).replace(/[\s-]/g, "");
  const email = clean(body.email);
  const businessType = clean(body.businessType);
  const service = clean(body.service);
  const message = clean(body.message);

  if (name.length < 2 || name.length > 100) {
    return NextResponse.json({ ok: false, error: "Please enter your name." }, { status: 400 });
  }
  if (businessName.length < 2 || businessName.length > 120) {
    return NextResponse.json({ ok: false, error: "Please enter your business name." }, { status: 400 });
  }
  if (!MOBILE_RE.test(mobile)) {
    return NextResponse.json({ ok: false, error: "Please enter a valid 10-digit Indian mobile number starting with 6–9." }, { status: 400 });
  }
  if (!EMAIL_RE.test(email) || email.length > 150) {
    return NextResponse.json({ ok: false, error: "Please enter a valid email address." }, { status: 400 });
  }
  if (!BUSINESS_TYPES.includes(businessType)) {
    return NextResponse.json({ ok: false, error: "Please select your business type." }, { status: 400 });
  }
  if (!SERVICE_OPTIONS.includes(service)) {
    return NextResponse.json({ ok: false, error: "Please select the service you are interested in." }, { status: 400 });
  }
  if (message.length > 1000) {
    return NextResponse.json({ ok: false, error: "Your message is too long — please keep it under 1,000 characters." }, { status: 400 });
  }

  // No persistence is connected yet by design: no Supabase, no paid service,
  // no secrets. The enquiry is validated and acknowledged here.
  // To receive enquiries in production, connect a free form endpoint or
  // email service (see README.md) — do not add keys to the code.
  console.log("GServ AI enquiry received", { name, businessName, businessType, service, receivedAt: new Date().toISOString() });

  return NextResponse.json({ ok: true, message: "Enquiry received. Our team will contact you soon." });
}
