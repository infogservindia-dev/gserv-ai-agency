-- GServ AI — Phase 3 (email + social drafting, workflow automation)
-- migration 0006:
--   email_drafts, social_drafts, workflows, workflow_runs
-- Run in the SAME gserv-ai-agency Supabase project (ref shpaiwjluxqdcaplpwai).
-- NEVER run this against the existing GServ marketplace Supabase project.
-- How to run: Supabase Dashboard -> SQL Editor -> paste this file -> Run.
-- Idempotent: safe to re-run; existing tables/columns/policies are kept.
--
-- Tables:
--   email_drafts  — AI-drafted follow-up emails. Draft -> Approved ->
--                    Sent (or Failed). Sent only via the admin send route
--                    to one explicit address at a time.
--   social_drafts — AI-drafted social captions. Draft -> Scheduled ->
--                    Posted. Deletes are soft (status 'Deleted').
--   workflows     — automation rules: when a trigger event happens
--                    (new lead / booking / enquiry), run an action.
--   workflow_runs — one row per rule execution (Success/Failed), with
--                    the payload that triggered it. Never mutated;
--                    a retry inserts a NEW row.
--
-- All four tables are ADMIN-ONLY: no anon/public policies at all.
-- RLS policies allow SELECT/INSERT/UPDATE only for authenticated users
-- passing public.is_admin() (the allow-list from migration 0002).
-- There is NO DELETE policy for anyone — hard deletes (unused workflow
-- rules, draft emails) are done server-side via the service client
-- only after the admin session + status checks in the API route.
--
-- IMPORTANT (lesson from 2 Dec 2026): RLS policies alone are NOT enough.
-- Tables created in the SQL Editor get NO privileges by default, so
-- every access fails with Postgres 42501 before RLS is evaluated.
-- The GRANTs at the end of this file match the policies (least
-- privilege) and must be run together with the policies.

-- ---------------------------------------------------------------------
-- 1. email_drafts
-- ---------------------------------------------------------------------
create table if not exists public.email_drafts (
  id uuid primary key default gen_random_uuid(),
  business_id text not null default 'gserv-ai',
  subject text not null default '',
  body text not null default '',
  audience text not null default '',
  topic text not null default '',
  status text not null default 'Draft'
    check (status in ('Draft', 'Approved', 'Sent', 'Failed')),
  sent_to text not null default '',
  resend_id text not null default '',
  error text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function public.set_email_drafts_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists email_drafts_set_updated_at on public.email_drafts;
create trigger email_drafts_set_updated_at
  before update on public.email_drafts
  for each row execute function public.set_email_drafts_updated_at();

create index if not exists email_drafts_created_at_idx on public.email_drafts (created_at desc);
create index if not exists email_drafts_status_idx on public.email_drafts (status);
create index if not exists email_drafts_business_idx on public.email_drafts (business_id);

alter table public.email_drafts enable row level security;

-- Admins only: SELECT, INSERT and UPDATE. No anon/public access.
drop policy if exists "Admins can read email_drafts" on public.email_drafts;
create policy "Admins can read email_drafts"
  on public.email_drafts
  for select
  to authenticated
  using (public.is_admin());

drop policy if exists "Admins can insert email_drafts" on public.email_drafts;
create policy "Admins can insert email_drafts"
  on public.email_drafts
  for insert
  to authenticated
  with check (public.is_admin());

drop policy if exists "Admins can update email_drafts" on public.email_drafts;
create policy "Admins can update email_drafts"
  on public.email_drafts
  for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- No DELETE policy for anyone.

-- ---------------------------------------------------------------------
-- 2. social_drafts
-- ---------------------------------------------------------------------
create table if not exists public.social_drafts (
  id uuid primary key default gen_random_uuid(),
  business_id text not null default 'gserv-ai',
  platform text not null
    check (platform in ('Instagram', 'Facebook', 'LinkedIn', 'X')),
  caption text not null default '',
  hashtags text not null default '',
  scheduled_date date null,
  status text not null default 'Draft'
    check (status in ('Draft', 'Scheduled', 'Posted', 'Deleted')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function public.set_social_drafts_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists social_drafts_set_updated_at on public.social_drafts;
create trigger social_drafts_set_updated_at
  before update on public.social_drafts
  for each row execute function public.set_social_drafts_updated_at();

create index if not exists social_drafts_created_at_idx on public.social_drafts (created_at desc);
create index if not exists social_drafts_status_idx on public.social_drafts (status);
create index if not exists social_drafts_platform_idx on public.social_drafts (platform);
create index if not exists social_drafts_business_idx on public.social_drafts (business_id);

alter table public.social_drafts enable row level security;

-- Admins only: SELECT, INSERT and UPDATE. No anon/public access.
drop policy if exists "Admins can read social_drafts" on public.social_drafts;
create policy "Admins can read social_drafts"
  on public.social_drafts
  for select
  to authenticated
  using (public.is_admin());

drop policy if exists "Admins can insert social_drafts" on public.social_drafts;
create policy "Admins can insert social_drafts"
  on public.social_drafts
  for insert
  to authenticated
  with check (public.is_admin());

drop policy if exists "Admins can update social_drafts" on public.social_drafts;
create policy "Admins can update social_drafts"
  on public.social_drafts
  for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- No DELETE policy for anyone (deletes are soft: status -> 'Deleted').

-- ---------------------------------------------------------------------
-- 3. workflows
-- ---------------------------------------------------------------------
create table if not exists public.workflows (
  id uuid primary key default gen_random_uuid(),
  business_id text not null default 'gserv-ai',
  name text not null,
  trigger text not null
    check (trigger in ('new_lead', 'new_booking', 'new_enquiry')),
  action text not null
    check (action in ('create_email_draft', 'mark_lead_contacted')),
  enabled boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function public.set_workflows_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists workflows_set_updated_at on public.workflows;
create trigger workflows_set_updated_at
  before update on public.workflows
  for each row execute function public.set_workflows_updated_at();

create index if not exists workflows_created_at_idx on public.workflows (created_at desc);
create index if not exists workflows_trigger_idx on public.workflows (trigger);
create index if not exists workflows_business_idx on public.workflows (business_id);

alter table public.workflows enable row level security;

-- Admins only: SELECT, INSERT and UPDATE. No anon/public access.
drop policy if exists "Admins can read workflows" on public.workflows;
create policy "Admins can read workflows"
  on public.workflows
  for select
  to authenticated
  using (public.is_admin());

drop policy if exists "Admins can insert workflows" on public.workflows;
create policy "Admins can insert workflows"
  on public.workflows
  for insert
  to authenticated
  with check (public.is_admin());

drop policy if exists "Admins can update workflows" on public.workflows;
create policy "Admins can update workflows"
  on public.workflows
  for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- No DELETE policy for anyone (hard delete of an unused rule is done
-- server-side via the service client after the runs check).

-- ---------------------------------------------------------------------
-- 4. workflow_runs
-- ---------------------------------------------------------------------
create table if not exists public.workflow_runs (
  id uuid primary key default gen_random_uuid(),
  business_id text not null default 'gserv-ai',
  workflow_id uuid references public.workflows(id),
  trigger_event text not null
    check (trigger_event in ('new_lead', 'new_booking', 'new_enquiry')),
  status text not null default 'Success'
    check (status in ('Success', 'Failed')),
  detail text not null default '',
  error text not null default '',
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function public.set_workflow_runs_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists workflow_runs_set_updated_at on public.workflow_runs;
create trigger workflow_runs_set_updated_at
  before update on public.workflow_runs
  for each row execute function public.set_workflow_runs_updated_at();

create index if not exists workflow_runs_created_at_idx on public.workflow_runs (created_at desc);
create index if not exists workflow_runs_workflow_idx on public.workflow_runs (workflow_id);
create index if not exists workflow_runs_status_idx on public.workflow_runs (status);
create index if not exists workflow_runs_business_idx on public.workflow_runs (business_id);

alter table public.workflow_runs enable row level security;

-- Admins only: SELECT, INSERT and UPDATE. No anon/public access.
-- (Runs are written by the server via the service client; admins read
-- them in the dashboard. Rows are never mutated after insert — a retry
-- inserts a NEW row.)
drop policy if exists "Admins can read workflow_runs" on public.workflow_runs;
create policy "Admins can read workflow_runs"
  on public.workflow_runs
  for select
  to authenticated
  using (public.is_admin());

drop policy if exists "Admins can insert workflow_runs" on public.workflow_runs;
create policy "Admins can insert workflow_runs"
  on public.workflow_runs
  for insert
  to authenticated
  with check (public.is_admin());

drop policy if exists "Admins can update workflow_runs" on public.workflow_runs;
create policy "Admins can update workflow_runs"
  on public.workflow_runs
  for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- No DELETE policy for anyone.

-- ---------------------------------------------------------------------
-- 5. GRANTs — must match the policies above (least privilege).
--    Without these, every access fails with Postgres 42501.
--    NOT anon: these tables are admin-only, so anon gets nothing.
-- ---------------------------------------------------------------------
grant select, insert, update on public.email_drafts to authenticated;
grant select, insert, update on public.email_drafts to service_role;

grant select, insert, update on public.social_drafts to authenticated;
grant select, insert, update on public.social_drafts to service_role;

grant select, insert, update on public.workflows to authenticated;
grant select, insert, update on public.workflows to service_role;

grant select, insert, update on public.workflow_runs to authenticated;
grant select, insert, update on public.workflow_runs to service_role;
