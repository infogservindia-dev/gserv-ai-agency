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

export const LEAD_STATUSES = ["New", "Contacted", "Qualified", "Converted", "Lost"] as const;

export type LeadStatus = (typeof LEAD_STATUSES)[number];

export function isValidLeadStatus(value: unknown): value is LeadStatus {
  return typeof value === "string" && (LEAD_STATUSES as readonly string[]).includes(value);
}

/** One row of public.leads, as returned by the admin API. */
export type Lead = {
  id: string;
  business_id: string;
  name: string;
  phone: string;
  business_name: string;
  interested_service: string;
  source: string;
  status: LeadStatus;
  created_at: string;
  updated_at: string;
};

export const APPOINTMENT_STATUSES = ["Booked", "Cancelled", "Completed"] as const;

export type AppointmentStatus = (typeof APPOINTMENT_STATUSES)[number];

export function isValidAppointmentStatus(value: unknown): value is AppointmentStatus {
  return typeof value === "string" && (APPOINTMENT_STATUSES as readonly string[]).includes(value);
}

/** One row of public.appointments, as returned by the admin API. */
export type Appointment = {
  id: string;
  business_id: string;
  reference: string;
  name: string;
  phone: string;
  email: string;
  service: string;
  slot_date: string;
  slot_time: string;
  status: AppointmentStatus;
  created_at: string;
  updated_at: string;
};

export const TICKET_STATUSES = ["Open", "Escalated", "Resolved"] as const;

export type TicketStatus = (typeof TICKET_STATUSES)[number];

export function isValidTicketStatus(value: unknown): value is TicketStatus {
  return typeof value === "string" && (TICKET_STATUSES as readonly string[]).includes(value);
}

/** One row of public.support_tickets, as returned by the admin API. */
export type SupportTicket = {
  id: string;
  business_id: string;
  customer_name: string | null;
  customer_email: string | null;
  issue: string;
  status: TicketStatus;
  created_at: string;
  updated_at: string;
};
