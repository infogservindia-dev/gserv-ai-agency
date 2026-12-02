/**
 * Server-only admin access rules (Phase 4/5).
 *
 * SERVER ONLY — never import this file from a client component.
 * (It imports the Supabase server client, which depends on next/headers.)
 *
 * ADMIN ALLOW-LIST (app level):
 * Set ADMIN_EMAILS in Vercel env vars as a comma-separated list of the
 * admin users' email addresses, e.g. "owner@example.com, manager@example.com".
 * - When ADMIN_EMAILS is set, only those emails can use /admin and the
 *   admin API routes. Any other signed-in user is signed out / rejected.
 * - When ADMIN_EMAILS is NOT set, any authenticated user can access the
 *   dashboard. That is the current fallback ONLY so the dashboard can be
 *   tested while it is being set up — it must NOT go live like that.
 *   The admin pages show a warning banner until the allow-list is set.
 *
 * DATABASE-LEVEL CAVEAT (read this before calling the dashboard secure):
 * The Phase 1 migration (0001_create_enquiries.sql) grants SELECT/UPDATE
 * on public.enquiries to ANY authenticated user. This allow-list is
 * enforced in the Next.js app only; a person with a valid Supabase
 * session could still read enquiries directly through the Supabase API.
 * Before go-live, Phase 4 must add a second migration that tightens the
 * RLS policies to the admin allow-list (or an is_admin flag). Until then,
 * do NOT claim the dashboard is admin-only — it is allow-listed in the
 * app, not yet at the database.
 */
import { createSupabaseServerClient } from "@/lib/supabase-server";

/** Admin emails from the ADMIN_EMAILS env var (lowercase, trimmed). */
export function getAdminAllowList(): string[] {
  const raw = process.env.ADMIN_EMAILS ?? "";
  return raw
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
}

export function isAdminEmail(email: string | null | undefined): boolean {
  if (!email) return false;
  const allowList = getAdminAllowList();
  // No allow-list configured yet: fall back to any authenticated user
  // (see the caveat above — set ADMIN_EMAILS before going live).
  if (allowList.length === 0) return true;
  return allowList.includes(email.toLowerCase());
}

export type AdminSession = {
  user: { id: string; email: string | null };
  allowListConfigured: boolean;
};

/**
 * Returns the current admin session, or null when there is no signed-in
 * user or the user is not on the allow-list. Never throws for a missing
 * session — callers redirect to /admin/login instead.
 */
export async function getAdminSession(): Promise<AdminSession | null> {
  try {
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser();
    if (error || !user) return null;
    if (!isAdminEmail(user.email)) return null;
    return {
      user: { id: user.id, email: user.email ?? null },
      allowListConfigured: getAdminAllowList().length > 0,
    };
  } catch {
    // Supabase not configured (or unreachable): no session.
    return null;
  }
}
