/**
 * Admin constants and types (Phase 4).
 *
 * CLIENT-SAFE: this file must not import anything server-only
 * (no next/headers, no Supabase server client). It is imported by the
 * client-side AdminDashboard component. Server-only admin logic lives in
 * src/lib/admin-server.ts.
 */
export const ENQUIRY_STATUSES = [
  "New",
  "Contacted",
  "Demo Scheduled",
  "Interested",
  "Converted",
  "Lost",
] as const;

export type EnquiryStatus = (typeof ENQUIRY_STATUSES)[number];

export function isValidEnquiryStatus(value: unknown): value is EnquiryStatus {
  return typeof value === "string" && (ENQUIRY_STATUSES as readonly string[]).includes(value);
}

/** One row of public.enquiries, as returned by the admin API. */
export type Enquiry = {
  id: string;
  customer_name: string;
  business_name: string;
  mobile_number: string;
  email: string;
  business_type: string;
  interested_service: string;
  message: string;
  internal_notes: string;
  status: EnquiryStatus;
  created_at: string;
  updated_at: string;
};
