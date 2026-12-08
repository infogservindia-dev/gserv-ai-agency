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

// ---------------------------------------------------------------------
// Phase 3 — email drafts, social drafts, workflows, workflow runs.
// ---------------------------------------------------------------------

export const EMAIL_DRAFT_STATUSES = ["Draft", "Approved", "Sent", "Failed"] as const;

export type EmailDraftStatus = (typeof EMAIL_DRAFT_STATUSES)[number];

export function isValidEmailDraftStatus(value: unknown): value is EmailDraftStatus {
  return typeof value === "string" && (EMAIL_DRAFT_STATUSES as readonly string[]).includes(value);
}

/** One row of public.email_drafts, as returned by the admin API. */
export type EmailDraft = {
  id: string;
  business_id: string;
  subject: string;
  body: string;
  audience: string;
  topic: string;
  status: EmailDraftStatus;
  sent_to: string;
  resend_id: string;
  error: string;
  created_at: string;
  updated_at: string;
};

export const SOCIAL_PLATFORMS = ["Instagram", "Facebook", "LinkedIn", "X"] as const;

export type SocialPlatform = (typeof SOCIAL_PLATFORMS)[number];

export function isValidSocialPlatform(value: unknown): value is SocialPlatform {
  return typeof value === "string" && (SOCIAL_PLATFORMS as readonly string[]).includes(value);
}

export const SOCIAL_DRAFT_STATUSES = ["Draft", "Scheduled", "Posted", "Deleted"] as const;

export type SocialDraftStatus = (typeof SOCIAL_DRAFT_STATUSES)[number];

export function isValidSocialDraftStatus(value: unknown): value is SocialDraftStatus {
  return typeof value === "string" && (SOCIAL_DRAFT_STATUSES as readonly string[]).includes(value);
}

/** One row of public.social_drafts, as returned by the admin API. */
export type SocialDraft = {
  id: string;
  business_id: string;
  platform: SocialPlatform;
  caption: string;
  hashtags: string;
  scheduled_date: string | null;
  status: SocialDraftStatus;
  created_at: string;
  updated_at: string;
};

export const WORKFLOW_TRIGGERS = ["new_lead", "new_booking", "new_enquiry"] as const;

export type WorkflowTrigger = (typeof WORKFLOW_TRIGGERS)[number];

export function isValidWorkflowTrigger(value: unknown): value is WorkflowTrigger {
  return typeof value === "string" && (WORKFLOW_TRIGGERS as readonly string[]).includes(value);
}

export const WORKFLOW_ACTIONS = ["create_email_draft", "mark_lead_contacted"] as const;

export type WorkflowAction = (typeof WORKFLOW_ACTIONS)[number];

export function isValidWorkflowAction(value: unknown): value is WorkflowAction {
  return typeof value === "string" && (WORKFLOW_ACTIONS as readonly string[]).includes(value);
}

/** One row of public.workflows, as returned by the admin API. */
export type WorkflowRule = {
  id: string;
  business_id: string;
  name: string;
  trigger: WorkflowTrigger;
  action: WorkflowAction;
  enabled: boolean;
  created_at: string;
  updated_at: string;
};

export const WORKFLOW_RUN_STATUSES = ["Success", "Failed"] as const;

export type WorkflowRunStatus = (typeof WORKFLOW_RUN_STATUSES)[number];

export function isValidWorkflowRunStatus(value: unknown): value is WorkflowRunStatus {
  return typeof value === "string" && (WORKFLOW_RUN_STATUSES as readonly string[]).includes(value);
}

/** One row of public.workflow_runs, as returned by the admin API. */
export type WorkflowRun = {
  id: string;
  business_id: string;
  workflow_id: string | null;
  trigger_event: WorkflowTrigger;
  status: WorkflowRunStatus;
  detail: string;
  error: string;
  payload: Record<string, unknown>;
  created_at: string;
  updated_at: string;
};
