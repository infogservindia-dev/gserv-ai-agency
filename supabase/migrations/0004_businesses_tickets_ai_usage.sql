-- GServ AI — Phase 1 (real AI platform) migration 0004:
--   businesses, support_tickets, ai_usage_logs
-- Run in the SAME gserv-ai-agency Supabase project (ref shpaiwjluxqdcaplpwai).
-- NEVER run this against the existing GServ marketplace Supabase project.
-- How to run: Supabase Dashboard -> SQL Editor -> paste this file -> Run.
-- Idempotent: safe to re-run; existing tables/columns/policies are kept.
--
-- Tables:
--   businesses      — one row per client business (multi-client structure;
--                      Phase 1 seeds only GServ AI itself).
--   support_tickets — real tickets created from the /live-demo support tab.
--   ai_usage_logs   — best-effort log of AI chat calls (insert-only,
--                      service-role only; no public read).
--
-- IMPORTANT (lesson from 2 Dec 2026): RLS policies alone are NOT enough.
-- Tables created in the SQL Editor get NO privileges by default, so
-- every access fails with Postgres 42501 before RLS is evaluated.
-- The GRANTs at the end of this file match the policies (least
-- privilege) and must be run together with the policies.

-- ---------------------------------------------------------------------
-- 1. businesses
-- ---------------------------------------------------------------------
create table if not exists public.businesses (
  id text primary key,
  name text not null,
  industry text not null default '',
  tagline text not null default '',
  services jsonb not null default '[]'::jsonb,
  operating_hours text not null default '',
  contact_email text not null default '',
  location text not null default '',
  faqs jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Seed the GServ AI profile (matches src/lib/business.ts).
insert into public.businesses (id, name, industry, tagline, services, operating_hours, contact_email, location, faqs)
values (
  'gserv-ai',
  'GServ AI',
  'AI automation agency',
  'Automate Smarter. Grow Faster.',
  '["WhatsApp AI Automation", "AI Lead Management", "AI Customer Support", "Social Media Marketing Automation", "Business Workflow Automation", "Website Enquiry Automation", "Website Creation for Businesses"]'::jsonb,
  'Monday to Saturday, 9am–7pm IST',
  'info.gservindia@gmail.com',
  'Online — serving businesses across India',
  '[
    {"question": "What are your fees / pricing?", "answer": "Pricing is Contact for Pricing — it depends on the services and the size of the business. Ask the visitor to book a free demo or fill the enquiry form and the team will share a quote."},
    {"question": "What are your timings / operating hours?", "answer": "Monday to Saturday, 9am–7pm IST."},
    {"question": "Where are you located?", "answer": "GServ AI works fully online and serves businesses across India."},
    {"question": "What services do you offer?", "answer": "WhatsApp AI Automation, AI Lead Management, AI Customer Support, Social Media Marketing Automation, Business Workflow Automation, Website Enquiry Automation, and Website Creation for Businesses."},
    {"question": "How do I book a free demo?", "answer": "Fill the form on the Book a Free Demo page, or ask for name and phone number here and the team will call back to fix a time."},
    {"question": "Do you work with coaching institutes?", "answer": "Yes — coaching institutes are the first focus: instant answers on courses, fees, batches and timings, enquiry follow-up, and batch reminders."},
    {"question": "Do you offer refunds?", "answer": "Refund and service terms are agreed per project. Ask the visitor to share their details and the team will confirm the exact terms for their service."}
  ]'::jsonb
)
on conflict (id) do nothing;

alter table public.businesses enable row level security;
-- No public policies on businesses: only the server (service_role)
-- reads business profiles. A second business can be added later by the
-- owner in the SQL Editor; visitors never read this table directly.

-- ---------------------------------------------------------------------
-- 2. support_tickets
-- ---------------------------------------------------------------------
create table if not exists public.support_tickets (
  id uuid primary key default gen_random_uuid(),
  business_id text not null default 'gserv-ai',
  customer_name text,
  customer_email text,
  issue text not null,
  status text not null default 'Open'
    check (status in ('Open', 'Escalated', 'Resolved')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function public.set_support_tickets_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists support_tickets_set_updated_at on public.support_tickets;
create trigger support_tickets_set_updated_at
  before update on public.support_tickets
  for each row execute function public.set_support_tickets_updated_at();

create index if not exists support_tickets_created_at_idx on public.support_tickets (created_at desc);
create index if not exists support_tickets_status_idx on public.support_tickets (status);
create index if not exists support_tickets_business_idx on public.support_tickets (business_id);

alter table public.support_tickets enable row level security;

-- Public visitors: INSERT only (create a ticket; cannot read others).
drop policy if exists "Public can insert support tickets" on public.support_tickets;
create policy "Public can insert support tickets"
  on public.support_tickets
  for insert
  to anon
  with check (true);

-- Admins only: SELECT and UPDATE (view tickets, change status).
-- Reuses the is_admin() allow-list from migration 0002.
drop policy if exists "Admins can read support tickets" on public.support_tickets;
create policy "Admins can read support tickets"
  on public.support_tickets
  for select
  to authenticated
  using (public.is_admin());

drop policy if exists "Admins can update support tickets" on public.support_tickets;
create policy "Admins can update support tickets"
  on public.support_tickets
  for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- No DELETE policy for anyone.

-- ---------------------------------------------------------------------
-- 3. ai_usage_logs (insert-only, service-role only)
-- ---------------------------------------------------------------------
create table if not exists public.ai_usage_logs (
  id uuid primary key default gen_random_uuid(),
  business_id text not null default 'gserv-ai',
  mode text not null default '',
  provider text not null default 'none',
  prompt_chars integer not null default 0,
  reply_chars integer not null default 0,
  ok boolean not null default true,
  error text,
  created_at timestamptz not null default now()
);

create index if not exists ai_usage_logs_created_at_idx on public.ai_usage_logs (created_at desc);
create index if not exists ai_usage_logs_business_idx on public.ai_usage_logs (business_id);

alter table public.ai_usage_logs enable row level security;
-- No policies: anon/authenticated cannot read or write usage logs at
-- all. Only the server (service_role, which bypasses RLS) inserts them.

-- ---------------------------------------------------------------------
-- 4. GRANTs — must match the policies above (least privilege).
--    Without these, every access fails with Postgres 42501.
-- ---------------------------------------------------------------------
grant select on public.businesses to service_role;

grant insert on public.support_tickets to anon;
grant select, update on public.support_tickets to authenticated;
grant select, insert, update on public.support_tickets to service_role;

grant insert, select on public.ai_usage_logs to service_role;
