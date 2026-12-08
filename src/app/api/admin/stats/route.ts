import { NextResponse } from "next/server";
import { getSupabaseServiceClient, isSupabaseConfigured } from "@/lib/supabase";
import { getAdminSession } from "@/lib/admin-server";
import { getAiStatus } from "@/lib/ai";

/**
 * GET /api/admin/stats — admin-only overview numbers (Phase 2).
 * Returns row counts for enquiries, leads, appointments (live bookings),
 * support tickets (open) and AI usage (total calls + last 7 days),
 * plus Phase 3 counts: email drafts (all + sent), social drafts
 * (excluding deleted) and enabled workflows,
 * plus the honest integration status already shown on /live-demo:
 *   ai: { configured, provider, mode: "live" | "demo" }
 *   db: { configured }
 * Requires an admin session. Counts come from the service client
 * (server-side only); nothing here reaches the browser except numbers.
 */
export async function GET() {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ ok: false, error: "Not signed in." }, { status: 401 });
  }

  const ai = getAiStatus();
  const dbConfigured = isSupabaseConfigured();

  const stats = {
    enquiries: 0,
    leads: 0,
    appointmentsBooked: 0,
    ticketsOpen: 0,
    aiCallsTotal: 0,
    aiCallsLast7Days: 0,
    emailDrafts: 0,
    emailSent: 0,
    socialDrafts: 0,
    workflows: 0,
  };

  if (dbConfigured) {
    try {
      const supabase = getSupabaseServiceClient();
      const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
      const [enquiries, leads, appointments, tickets, aiTotal, aiWeek, emailAll, emailSent, social, workflowsEnabled] = await Promise.all([
        supabase.from("enquiries").select("id", { count: "exact", head: true }),
        supabase.from("leads").select("id", { count: "exact", head: true }),
        supabase.from("appointments").select("id", { count: "exact", head: true }).eq("status", "Booked"),
        supabase.from("support_tickets").select("id", { count: "exact", head: true }).eq("status", "Open"),
        supabase.from("ai_usage_logs").select("id", { count: "exact", head: true }),
        supabase.from("ai_usage_logs").select("id", { count: "exact", head: true }).gte("created_at", sevenDaysAgo),
        supabase.from("email_drafts").select("id", { count: "exact", head: true }),
        supabase.from("email_drafts").select("id", { count: "exact", head: true }).eq("status", "Sent"),
        supabase.from("social_drafts").select("id", { count: "exact", head: true }).neq("status", "Deleted"),
        supabase.from("workflows").select("id", { count: "exact", head: true }).eq("enabled", true),
      ]);
      stats.enquiries = enquiries.count ?? 0;
      stats.leads = leads.count ?? 0;
      stats.appointmentsBooked = appointments.count ?? 0;
      stats.ticketsOpen = tickets.count ?? 0;
      stats.aiCallsTotal = aiTotal.count ?? 0;
      stats.aiCallsLast7Days = aiWeek.count ?? 0;
      stats.emailDrafts = emailAll.count ?? 0;
      stats.emailSent = emailSent.count ?? 0;
      stats.socialDrafts = social.count ?? 0;
      stats.workflows = workflowsEnabled.count ?? 0;
    } catch (err) {
      console.error("GServ AI admin stats failed", err);
      return NextResponse.json({ ok: false, error: "Could not load stats." }, { status: 500 });
    }
  }

  return NextResponse.json({
    ok: true,
    stats,
    ai: { configured: ai.configured, provider: ai.provider, mode: ai.mode },
    db: { configured: dbConfigured },
  });
}
