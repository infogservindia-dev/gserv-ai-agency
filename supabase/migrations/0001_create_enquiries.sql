-- GServ AI — Phase 1 migration: enquiries table
-- Run in a NEW, separate Supabase project (gserv-ai-agency).
-- NEVER run this against the existing GServ marketplace Supabase project.
-- How to run: Supabase Dashboard -> SQL Editor -> paste this file -> Run.
-- Idempotent: safe to re-run; existing table/columns/policies are kept.

-- 1. Table
create table if not exists public.enquiries (
  id uuid primary key default gen_random_uuid(),
  customer_name text not null,
  business_name text not null,
  mobile_number text not null,
  email text not null,
  business_type text not null,
  interested_service text not null,
  message text not null default '',
  internal_notes text not null default '',
  status text not null default 'New'
    check (status in ('New', 'Contacted', 'Demo Scheduled', 'Interested', 'Converted', 'Lost')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- If re-running against a table created without internal_notes, add it.
alter table public.enquiries
  add column if not exists internal_notes text not null default '';

-- (Field-level validation — non-empty name, valid email/mobile — is done
-- in the Next.js API route before insert; see src/app/api/enquiry/route.ts.)

-- 2. updated_at trigger: bump updated_at on every update.
create or replace function public.set_enquiries_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists enquiries_set_updated_at on public.enquiries;
create trigger enquiries_set_updated_at
  before update on public.enquiries
  for each row execute function public.set_enquiries_updated_at();

-- 3. Indexes (for admin listing / filtering in Phase 4).
create index if not exists enquiries_created_at_idx on public.enquiries (created_at desc);
create index if not exists enquiries_status_idx on public.enquiries (status);
create index if not exists enquiries_email_idx on public.enquiries (email);

-- 4. Row Level Security: on by default; no row is readable unless a policy allows it.
alter table public.enquiries enable row level security;

-- 5. Policies
-- Public (anon) visitors: INSERT only. They can submit an enquiry but
-- cannot SELECT, UPDATE or DELETE any enquiry.
drop policy if exists "Public can insert enquiries" on public.enquiries;
create policy "Public can insert enquiries"
  on public.enquiries
  for insert
  to anon
  with check (true);

-- Authenticated administrators: SELECT and UPDATE only (view enquiries,
-- change status, add internal notes). No DELETE for now, so customer
-- records cannot be wiped from the dashboard by mistake.
-- NOTE: this allows any authenticated user to read/update. Phase 4 must
-- restrict admin access further (e.g. an allow-list of admin user ids /
-- an is_admin flag checked in the app, and/or a stricter policy), and
-- the first admin user must be created in Supabase Auth by the owner.
drop policy if exists "Authenticated admins can read enquiries" on public.enquiries;
create policy "Authenticated admins can read enquiries"
  on public.enquiries
  for select
  to authenticated
  using (true);

drop policy if exists "Authenticated admins can update enquiries" on public.enquiries;
create policy "Authenticated admins can update enquiries"
  on public.enquiries
  for update
  to authenticated
  using (true)
  with check (true);

-- No policy grants DELETE to anyone, and no policy grants SELECT to anon,
-- so public visitors cannot read enquiries and nobody can delete via the API.

-- 6. Table privileges (added 2 Dec 2026 — see migration 0003).
-- Policies alone are NOT enough: tables created through the SQL Editor
-- get no privileges for anon / authenticated / service_role by default,
-- so every access failed with Postgres 42501 "permission denied for
-- table enquiries" before RLS was even evaluated. Grants must match
-- the policies above (least privilege, no DELETE for anyone).
grant insert on public.enquiries to anon;
grant select, update on public.enquiries to authenticated;
grant select, insert, update on public.enquiries to service_role;
