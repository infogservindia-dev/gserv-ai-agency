-- GServ AI — Phase 2 (real leads + appointments) migration 0005:
--   leads, appointments
-- Run in the SAME gserv-ai-agency Supabase project (ref shpaiwjluxqdcaplpwai).
-- NEVER run this against the existing GServ marketplace Supabase project.
-- How to run: Supabase Dashboard -> SQL Editor -> paste this file -> Run.
-- Idempotent: safe to re-run; existing tables/columns/policies are kept.
--
-- Tables:
--   leads        — real leads captured from the /live-demo Lead Generation
--                   tab (name, phone, business, interested service, source,
--                   status). Visitors insert; admins read/update.
--   appointments — real bookings from the /live-demo Appointment Booking
--                   tab. One booking per business + date + time while its
--                   status is Booked (partial unique index, so a cancelled
--                   slot can be booked again). Visitors insert and cancel
--                   their own booking by reference; admins read/update.
--
-- IMPORTANT (lesson from 2 Dec 2026): RLS policies alone are NOT enough.
-- Tables created in the SQL Editor get NO privileges by default, so
-- every access fails with Postgres 42501 before RLS is evaluated.
-- The GRANTs at the end of this file match the policies (least
-- privilege) and must be run together with the policies.

-- ---------------------------------------------------------------------
-- 1. leads
-- ---------------------------------------------------------------------
create table if not exists public.leads (
  id uuid primary key default gen_random_uuid(),
  business_id text not null default 'gserv-ai',
  name text not null,
  phone text not null,
  business_name text not null default '',
  interested_service text not null default '',
  source text not null default 'Live Demo',
  status text not null default 'New'
    check (status in ('New', 'Contacted', 'Qualified', 'Converted', 'Lost')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function public.set_leads_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists leads_set_updated_at on public.leads;
create trigger leads_set_updated_at
  before update on public.leads
  for each row execute function public.set_leads_updated_at();

create index if not exists leads_created_at_idx on public.leads (created_at desc);
create index if not exists leads_status_idx on public.leads (status);
create index if not exists leads_business_idx on public.leads (business_id);
create index if not exists leads_phone_idx on public.leads (phone);

alter table public.leads enable row level security;

-- Public visitors: INSERT only (submit their details; cannot read others).
drop policy if exists "Public can insert leads" on public.leads;
create policy "Public can insert leads"
  on public.leads
  for insert
  to anon
  with check (true);

-- Admins only: SELECT and UPDATE (view leads, change status).
-- Reuses the is_admin() allow-list from migration 0002.
drop policy if exists "Admins can read leads" on public.leads;
create policy "Admins can read leads"
  on public.leads
  for select
  to authenticated
  using (public.is_admin());

drop policy if exists "Admins can update leads" on public.leads;
create policy "Admins can update leads"
  on public.leads
  for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- No DELETE policy for anyone.

-- ---------------------------------------------------------------------
-- 2. appointments
-- ---------------------------------------------------------------------
create table if not exists public.appointments (
  id uuid primary key default gen_random_uuid(),
  business_id text not null default 'gserv-ai',
  reference text not null unique,
  name text not null,
  phone text not null default '',
  email text not null default '',
  service text not null default '',
  slot_date date not null,
  slot_time text not null,
  status text not null default 'Booked'
    check (status in ('Booked', 'Cancelled', 'Completed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function public.set_appointments_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists appointments_set_updated_at on public.appointments;
create trigger appointments_set_updated_at
  before update on public.appointments
  for each row execute function public.set_appointments_updated_at();

create index if not exists appointments_created_at_idx on public.appointments (created_at desc);
create index if not exists appointments_status_idx on public.appointments (status);
create index if not exists appointments_business_idx on public.appointments (business_id);
create index if not exists appointments_slot_idx on public.appointments (slot_date, slot_time);

-- One live booking per business + date + time. Partial index (only
-- status = 'Booked') so a cancelled or completed slot can be booked
-- again, and so the API's pre-check and the database agree: a second
-- insert for the same slot fails with a unique violation (23505).
create unique index if not exists appointments_one_booked_slot_idx
  on public.appointments (business_id, slot_date, slot_time)
  where status = 'Booked';

alter table public.appointments enable row level security;

-- Public visitors: INSERT only (book a slot; cannot read others).
drop policy if exists "Public can insert appointments" on public.appointments;
create policy "Public can insert appointments"
  on public.appointments
  for insert
  to anon
  with check (true);

-- Admins only: SELECT and UPDATE (view bookings, change status).
drop policy if exists "Admins can read appointments" on public.appointments;
create policy "Admins can read appointments"
  on public.appointments
  for select
  to authenticated
  using (public.is_admin());

drop policy if exists "Admins can update appointments" on public.appointments;
create policy "Admins can update appointments"
  on public.appointments
  for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- No DELETE policy for anyone.

-- ---------------------------------------------------------------------
-- 3. GRANTs — must match the policies above (least privilege).
--    Without these, every access fails with Postgres 42501.
-- ---------------------------------------------------------------------
grant insert on public.leads to anon;
grant select, update on public.leads to authenticated;
grant select, insert, update on public.leads to service_role;

grant insert on public.appointments to anon;
grant select, update on public.appointments to authenticated;
grant select, insert, update on public.appointments to service_role;
