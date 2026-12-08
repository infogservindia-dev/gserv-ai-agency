// GServ AI — Phase 3 Resend scaffolding (DISABLED BY DEFAULT).
// No email is sent, and no key is in the code. This helper does nothing
// and returns { sent: false, reason: 'not-configured' } unless BOTH env
// vars are present:
//   RESEND_API_KEY         — Resend API key (server-only, Vercel env var)
//   ENQUIRY_NOTIFY_EMAIL   — official receiving email address (owner-supplied)
// Do NOT enable this until the owner has (a) given the official receiving
// email address and (b) approved Resend (free tier). No email address is
// invented here. The helper is NOT called from the enquiry API route yet —
// it will be wired in Phase 3 after that approval (see the comment in
// src/app/api/enquiry/route.ts after a successful insert).
// The "from" address below is Resend's default onboarding sender; the
// owner should replace it with a verified sender domain before go-live
// if they want branded mail (Resend requires domain verification for
// custom senders — that step needs owner approval, it is not done here).

import { Resend } from "resend";

export type EnquiryNotification = {
  customerName: string;
  businessName: string;
  mobileNumber: string;
  email: string;
  businessType: string;
  interestedService: string;
  message: string;
};

export type SendResult =
  | { sent: true; id: string }
  | { sent: false; reason: "not-configured" | "failed"; error?: string };

function plainTextBody(e: EnquiryNotification): string {
  return [
    "New enquiry on the GServ AI website.",
    "",
    `Customer: ${e.customerName}`,
    `Business: ${e.businessName}`,
    `Mobile: ${e.mobileNumber}`,
    `Email: ${e.email}`,
    `Business type: ${e.businessType}`,
    `Service interested in: ${e.interestedService}`,
    "",
    "Message:",
    e.message || "(no message)",
    "",
    "View and update this enquiry in the GServ AI admin dashboard.",
  ].join("\n");
}

export type DraftEmail = {
  to: string;
  subject: string;
  body: string;
};

/**
 * Send an approved admin email draft via Resend (Phase 3).
 * Sends ONLY to the single address passed in `to` — never to any other
 * address. Requires RESEND_API_KEY; without it, returns
 * { sent: false, reason: "not-configured" } and sends nothing.
 * The caller (admin send route) records the outcome on the draft.
 */
export async function sendDraftEmail(draft: DraftEmail): Promise<SendResult> {
  const apiKey = process.env.RESEND_API_KEY;

  // Disabled by default: without the key, send nothing.
  if (!apiKey) {
    return { sent: false, reason: "not-configured" };
  }

  try {
    const resend = new Resend(apiKey);
    const { data, error } = await resend.emails.send({
      from: "GServ AI <onboarding@resend.dev>",
      to: [draft.to],
      subject: draft.subject,
      text: draft.body,
    });
    if (error) {
      console.error("GServ AI draft email failed", error.message);
      return { sent: false, reason: "failed", error: error.message };
    }
    return { sent: true, id: data?.id ?? "" };
  } catch (err) {
    console.error("GServ AI draft email failed", err);
    return {
      sent: false,
      reason: "failed",
      error: err instanceof Error ? err.message : "Unknown error",
    };
  }
}
export async function sendEnquiryNotification(
  enquiry: EnquiryNotification
): Promise<SendResult> {
  const apiKey = process.env.RESEND_API_KEY;
  const notifyEmail = process.env.ENQUIRY_NOTIFY_EMAIL;

  // Disabled by default: without both env vars, send nothing.
  // A missing notification must never block or fail the enquiry itself.
  if (!apiKey || !notifyEmail) {
    return { sent: false, reason: "not-configured" };
  }

  try {
    const resend = new Resend(apiKey);
    const { data, error } = await resend.emails.send({
      from: "GServ AI <onboarding@resend.dev>",
      to: [notifyEmail],
      subject: `New GServ AI enquiry — ${enquiry.businessName}`,
      text: plainTextBody(enquiry),
    });
    if (error) {
      console.error("GServ AI enquiry email failed", error.message);
      return { sent: false, reason: "failed", error: error.message };
    }
    return { sent: true, id: data?.id ?? "" };
  } catch (err) {
    console.error("GServ AI enquiry email failed", err);
    return {
      sent: false,
      reason: "failed",
      error: err instanceof Error ? err.message : "Unknown error",
    };
  }
}
