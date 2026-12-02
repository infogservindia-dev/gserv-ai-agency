/**
 * Server-only Supabase helpers for GServ AI (Phase 1).
 *
 * IMPORTANT:
 * - Never import this file from client components. The service-role key
 *   must never reach the browser.
 * - No URL or key is hardcoded here. Everything comes from environment
 *   variables set in Vercel (and in .env.local for local dev, which is
 *   git-ignored and must never be committed).
 * - Do NOT point these at the existing GServ marketplace Supabase project.
 *   They belong to the NEW, separate gserv-ai-agency Supabase project only.
 */
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

function requiredEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(
      `Missing environment variable ${name}. Set it in Vercel (Project Settings > Environment Variables) for the new gserv-ai-agency Supabase project.`
    );
  }
  return value;
}

export function isSupabaseConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY &&
      process.env.SUPABASE_SERVICE_ROLE_KEY
  );
}

/**
 * Public (anon) client — safe for server-side reads that RLS allows.
 * Uses the anon key; RLS still applies.
 */
export function getSupabaseAnonClient(): SupabaseClient {
  return createClient(
    requiredEnv("NEXT_PUBLIC_SUPABASE_URL"),
    requiredEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY")
  );
}

/**
 * Service-role client — SERVER ONLY. Bypasses RLS, so use it only in
 * API routes / server actions after your own validation, never in
 * client code, and never log or return the key.
 * Used here for inserting public enquiries (the anon INSERT policy
 * would also allow it, but the service client keeps the insert path
 * explicit and server-side).
 */
export function getSupabaseServiceClient(): SupabaseClient {
  return createClient(
    requiredEnv("NEXT_PUBLIC_SUPABASE_URL"),
    requiredEnv("SUPABASE_SERVICE_ROLE_KEY"),
    { auth: { persistSession: false, autoRefreshToken: false } }
  );
}
