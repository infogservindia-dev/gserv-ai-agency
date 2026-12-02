-- GServ AI — Phase 1 fix: grant table privileges on public.enquiries
-- Run in the SAME new, separate Supabase project (gserv-ai-agency).
-- NEVER run this against the existing GServ marketplace Supabase project.
-- How to run: Supabase Dashboard -> SQL Editor -> paste this file -> Run.
-- Idempotent: safe to re-run.
--
-- ROOT CAUSE (found 2 Dec 2026 from Vercel runtime logs):
-- Migrations 0001 + 0002 created the table, enabled RLS and created
-- policies, but never GRANTed any privileges on the table to the
-- anon / authenticated / service_role roles. Tables created through the
-- SQL Editor do NOT get those grants automatically (only tables created
-- in the Dashboard Table Editor do). Postgres therefore rejected every
-- access with error 42501 "permission denied for table enquiries"
-- BEFORE RLS policies were even evaluated — the enquiry insert failed
-- and the admin dashboard could not load, even though the keys, the
-- URL, the migrations and the RLS policies were all correct.
-- The log hint said it directly:
--   "Grant the required privileges to the current role with:
--    GRANT SELECT ON public.enquiries TO authenticated;"
--
-- Grants below match the RLS policies exactly (least privilege):
--   anon: INSERT only (public visitors submit enquiries; the anon
--         INSERT policy still controls what they may insert).
--   authenticated: SELECT + UPDATE (admins read enquiries and change
--         status / notes; is_admin() in migration 0002 still controls
--         WHO may do it at the RLS level).
--   service_role: SELECT + INSERT + UPDATE (server-side enquiry insert
--         and duplicate check). No DELETE for anyone — customer records
--         still cannot be wiped through the API.

grant insert on public.enquiries to anon;
grant select, update on public.enquiries to authenticated;
grant select, insert, update on public.enquiries to service_role;

-- No grant on public.admins is needed: public.is_admin() is
-- SECURITY DEFINER and reads that table as its owner, not as the
-- calling role.
