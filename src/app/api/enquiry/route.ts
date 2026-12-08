import { NextResponse } from "next/server";
import { BUSINESS_TYPES, SERVICE_OPTIONS } from "@/lib/data";
import {
  getSupabaseServiceClient,
  isSupabaseConfigured,
} from "@/lib/supabase";
import { getClientIp, isRateLimited, normaliseMobile } from "@/lib/rate-limit";
import { sendEnquiryNotification } from "@/lib/email";
import { runWorkflows } from "@/lib/workflows";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
// Indian mobile: 10 digits starting 6-9, optional +91 / 91 / 0 prefix
const MOBILE_RE = /^(?:\+?91|0)?[6-9]\d{9}$/;

function clean(v: unknown): string {
  return typeof v === "string" ? v.trim().replace(/\s+/g, " ") : "";
}

export async function POST(request: Request) {
  const startedAt = Date.now();
  const log = (outcome: string, status: number, error?: unknown) =>
    console.log("GServ AI enquiry POST", {
      outcome,
      status,
      durationMs: Date.now() - startedAt,
      ...(error ? { error: error instanceof Error ? error.message : String(error) } : {}),
    });
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    log("invalid-json", 400);
    return NextResponse.json({ ok: false, error: "Invalid request. Please try again." }, { status: 400 });
  }

  // Honeypot: bots fill this hidden field; real users never see it.
  // Return a fake success without counting it against the rate limit.
  if (clean(body.website)) {
    log("honeypot", 200);
    return NextResponse.json({ ok: true, message: "Enquiry received." });
  }

  // Phase 2/5 — rate limiting: max 5 submissions per IP per 10 minutes.
  // In-memory and per server instance (see src/lib/rate-limit.ts), so
  // this is best-effort; the duplicate check below is the durable guard.
  if (isRateLimited(getClientIp(request))) {
    log("rate-limited", 429);
    return NextResponse.json(
      { ok: false, error: "Too many enquiries from this device. Please wait 10 minutes and try again." },
      { status: 429 }
    );
  }

  const name = clean(body.name);
  const businessName = clean(body.businessName);
  const mobile = clean(body.mobile).replace(/[\s-]/g, "");
  const email = clean(body.email);
  const businessType = clean(body.businessType);
  const service = clean(body.service);
  const message = clean(body.message);

  if (name.length < 2 || name.length > 100) {
    log("validation", 400, "name");
    return NextResponse.json({ ok: false, error: "Please enter your name." }, { status: 400 });
  }
  if (businessName.length < 2 || businessName.length > 120) {
    log("validation", 400, "businessName");
    return NextResponse.json({ ok: false, error: "Please enter your business name." }, { status: 400 });
  }
  if (!MOBILE_RE.test(mobile)) {
    log("validation", 400, "mobile");
    return NextResponse.json({ ok: false, error: "Please enter a valid 10-digit Indian mobile number starting with 6–9." }, { status: 400 });
  }
  if (!EMAIL_RE.test(email) || email.length > 150) {
    log("validation", 400, "email");
    return NextResponse.json({ ok: false, error: "Please enter a valid email address." }, { status: 400 });
  }
  if (!BUSINESS_TYPES.includes(businessType)) {
    log("validation", 400, "businessType");
    return NextResponse.json({ ok: false, error: "Please select your business type." }, { status: 400 });
  }
  if (!SERVICE_OPTIONS.includes(service)) {
    log("validation", 400, "service");
    return NextResponse.json({ ok: false, error: "Please select the service you are interested in." }, { status: 400 });
  }
  if (message.length > 1000) {
    log("validation", 400, "message");
    return NextResponse.json({ ok: false, error: "Your message is too long — please keep it under 1,000 characters." }, { status: 400 });
  }

  // --- Phase 1: Supabase insert path (disabled until configured) ---
  // If the new gserv-ai-agency Supabase project is configured (env vars
  // set in Vercel), save the enquiry to public.enquiries. On ANY insert
  // failure, return an error — never report success if the save failed.
  // If env vars are absent, this block is skipped and the temporary
  // behaviour below runs instead (validate + log + return success).
  // This is temporary until Phase 1 is configured; do not treat a
  // success response in that mode as proof the enquiry was stored.
  if (isSupabaseConfigured()) {
    try {
      const supabase = getSupabaseServiceClient();

      // Phase 2 — duplicate check: same email + same mobile within the
      // last 10 minutes is treated as an accidental double-submit / spam
      // and rejected with 409. Mobile is compared on its last 10 digits
      // (stored numbers may carry a +91 / 91 / 0 prefix).
      // NOTE: when Supabase is not configured, this check is skipped —
      // the temporary fallback below cannot check for duplicates.
      const tenMinutesAgo = new Date(Date.now() - 10 * 60 * 1000).toISOString();
      const { data: recent, error: dupError } = await supabase
        .from("enquiries")
        .select("id, mobile_number")
        .ilike("email", email)
        .gte("created_at", tenMinutesAgo);
      if (!dupError && recent) {
        const isDuplicate = recent.some(
          (row) => normaliseMobile(String(row.mobile_number ?? "")) === normaliseMobile(mobile)
        );
        if (isDuplicate) {
          log("duplicate", 409);
          return NextResponse.json(
            { ok: false, error: "You have already sent an enquiry in the last few minutes. Please wait a little while before sending another." },
            { status: 409 }
          );
        }
      }

      const { data: inserted, error } = await supabase
        .from("enquiries")
        .insert({
          customer_name: name,
          business_name: businessName,
          mobile_number: mobile,
          email,
          business_type: businessType,
          interested_service: service,
          message,
          status: "New",
        })
        .select("id")
        .single();
      if (error) {
        console.error("GServ AI enquiry insert failed", error.message);
        log("insert-failed", 500, error.message);
        return NextResponse.json(
          { ok: false, error: "We could not save your enquiry. Please try again." },
          { status: 500 }
        );
      }
      // --- Phase 3: workflow hooks (best-effort) ---
      // The enquiry is already saved at this point. A workflow failure
      // must NEVER turn this success response into an error.
      try {
        await runWorkflows("new_enquiry", {
          enquiryId: inserted?.id ?? null,
          customerName: name,
          businessName: businessName,
          email,
          interestedService: service,
        });
      } catch (err) {
        console.error("GServ AI enquiry workflows failed", err);
      }
    } catch (err) {
      console.error("GServ AI enquiry insert failed", err);
      log("insert-failed", 500, err);
      return NextResponse.json(
        { ok: false, error: "We could not save your enquiry. Please try again." },
        { status: 500 }
      );
    }
    // --- Phase 3: Resend notification (approved by owner, free tier) ---
    // The enquiry is already saved at this point. A failed or
    // unconfigured email must NEVER turn this success response into an
    // error — log the outcome and return success regardless.
    try {
      const emailResult = await sendEnquiryNotification({
        customerName: name,
        businessName: businessName,
        mobileNumber: mobile,
        email,
        businessType: businessType,
        interestedService: service,
        message,
      });
      if (emailResult.sent) {
        console.log("GServ AI enquiry email sent", { id: emailResult.id });
      } else if (emailResult.reason !== "not-configured") {
        console.error("GServ AI enquiry email not sent", emailResult);
      }
    } catch (err) {
      console.error("GServ AI enquiry email failed", err);
    }
    log("saved", 200);
    return NextResponse.json({ ok: true, message: "Enquiry received. Our team will contact you soon." });
  }

  // Temporary fallback (no Supabase configured yet): no persistence, no
  // paid service, no secrets. The enquiry is validated and acknowledged
  // here, and logged to the server console only.
  console.log("GServ AI enquiry received (not stored — Supabase not configured)", { name, businessName, businessType, service, receivedAt: new Date().toISOString() });
  log("saved-unconfigured", 200);

  return NextResponse.json({ ok: true, message: "Enquiry received. Our team will contact you soon." });
}
