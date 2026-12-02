-- GServ AI — Phase 5 migration: tighten enquiries RLS to admins only
-- Run AFTER 0001_create_enquiries.sql, in the SAME new, separate
-- Supabase project (gserv-ai-agency).
-- NEVER run this against the existing GServ marketplace Supabase project.
-- How to run: Supabase Dashboard -> SQL Editor -> paste this file -> Run.
-- Idempotent: safe to re-run; existing tables/policies are kept or replaced.
--
-- What this fixes: 0001 allowed ANY authenticated Supabase user to
-- SELECT/UPDATE public.enquiries. The app-level ADMIN_EMAILS allow-list
-- alone is not enough — a non-admin who somehow got an Auth account (or
-- a leaked user session) could read customer records through the
-- Supabase API directly. After this migration, only users whose email is
-- listed in public.admins can read or update enquiries, at the database
-- level. Public visitors can still INSERT enquiries (unchanged).
--
-- NOTE — env-only alternative: if the owner prefers the app-level
-- ADMIN_EMAILS check only and does NOT want a database allow-list, this
-- migration can be skipped. That is NOT recommended: the app check can
-- be bypassed if a route is ever misconfigured, while the RLS check
-- cannot. The default should be to run this migration.

-- 1. Admin allow-list table (database-side, not an env var).
--    One row per administrator, keyed by the email of their Supabase
--    Auth user. The email must match auth.jwt() ->> 'email' exactly
--    (same case as in Supabase Auth).
create table if not exists public.admins (
  email text primary key,
  created_at timestamptz not null default now()
);

-- RLS on the allow-list itself: no direct access for anyone through the
-- API. The is_admin() function below is SECURITY DEFINER, so it can
-- read this table even though ordinary users cannot. The owner manages
-- rows from the SQL Editor (which bypasses RLS) or via the service-role
-- key on the server — never from the browser.
alter table public.admins enable row level security;
-- No policies on public.admins: anon/authenticated cannot SELECT,
-- INSERT, UPDATE or DELETE it through the API at all.

-- 2. Helper: is this signed-in user an admin?
--    SECURITY DEFINER so it can read public.admins despite its RLS.
--    STABLE + returns boolean. The email comes from the caller's JWT,
--    which Supabase verifies — it cannot be forged by the client.
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.admins
    where email = (auth.jwt() ->> 'email')
  );
$$;

-- Only authenticated users should be able to call it; anon calls will
-- simply see no JWT email and return false.
revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to authenticated;

-- 3. Drop the broad authenticated policies created by 0001.
drop policy if exists "Authenticated admins can read enquiries" on public.enquiries;
drop policy if exists "Authenticated admins can update enquiries" on public.enquiries;

-- 4. Admin-only policies (replace the dropped ones).
--    SELECT: only admins can list / view enquiries.
create policy "Admins can read enquiries"
  on public.enquiries
  for select
  to authenticated
  using (public.is_admin());

--    UPDATE: only admins can change status / add internal notes.
--    The updated_at trigger from 0001 still bumps updated_at on update.
create policy "Admins can update enquiries"
  on public.enquiries
  for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- 5. Unchanged from 0001 (kept, not re-created here):
--    - "Public can insert enquiries": anon INSERT only, with check (true).
--      Public visitors can submit enquiries but cannot read, update or
--      delete them.
--    - No DELETE policy for anyone, so customer records cannot be wiped
--      through the API. Deletion, if ever needed, is done by the owner
--      in the Supabase Dashboard / SQL Editor.

-- 6. AFTER running this migration, the owner must add their admin email:
--      insert into public.admins (email) values ('owner@example.com');
--    Run that in the SQL Editor (it bypasses RLS). Replace
--    'owner@example.com' with the email of the Supabase Auth user
--    created in Authentication -> Users. Until that row exists, even the
--    owner cannot read enquiries — that is the intended safe default.
--    To add another admin later, repeat the insert with their email.
--    To remove an admin: delete from public.admins where email = '...';
--    (also disable/delete their Auth user if they should lose login).
--
--    IMPORTANT: the email in public.admins must match the Auth user's
--    email exactly, and the same email must also be in the ADMIN_EMAILS
--    env var in Vercel (the app-level allow-list). Both checks must pass
--    for the dashboard to work; either one alone is not enough.
