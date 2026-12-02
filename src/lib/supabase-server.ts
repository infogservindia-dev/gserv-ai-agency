/**
 * Server-side Supabase client for the admin dashboard (Phase 4/5).
 *
 * SERVER ONLY — never import this file from a client component.
 * It reads the user's Supabase Auth session from cookies via
 * @supabase/ssr, so Row Level Security applies as the logged-in user:
 * an authenticated user can SELECT/UPDATE enquiries only as far as the
 * Phase 1 RLS policies allow.
 *
 * NO keys are hardcoded. The URL and anon key come from environment
 * variables (NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY).
 * The service-role key is NOT used here — admin reads/writes go through
 * the user's own session, never a bypass key.
 *
 * NOTE — admin access is NOT fully locked down yet:
 * The Phase 1 migration allows ANY authenticated user to SELECT/UPDATE
 * enquiries at the database level. The app adds an allow-list check
 * (see src/lib/admin-server.ts, ADMIN_EMAILS) in the admin pages and API
 * routes, but that is app-level only. Before the dashboard goes live,
 * Phase 4 must tighten this — e.g. a second migration that restricts
 * the RLS policies to an admin allow-list / is_admin flag. Do NOT
 * describe the dashboard as "admin-only" until that is done.
 */
import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { cookies } from "next/headers";
import { isSupabaseConfigured } from "@/lib/supabase";

export function isAdminBackendConfigured(): boolean {
  return isSupabaseConfigured();
}

/**
 * Supabase client bound to the current request's auth cookies.
 * Throws if the Supabase env vars are not set (project not created yet).
 */
export async function createSupabaseServerClient() {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
    throw new Error(
      "Supabase is not configured. Create the new gserv-ai-agency Supabase project and set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY in Vercel."
    );
  }
  const cookieStore = await cookies();
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet: { name: string; value: string; options: CookieOptions }[]) {
          // setAll is called after login/logout in route handlers. In a
          // Server Component it throws, so swallow it there — the page
          // re-checks the session on the next request instead.
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            );
          } catch {
            // Called from a Server Component — ignore.
          }
        },
      },
    }
  );
}
