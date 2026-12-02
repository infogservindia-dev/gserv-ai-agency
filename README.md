# GServ AI — AI Automation Agency Website

**GServ AI Automation Agency — Automate Smarter. Grow Faster.**

A fully online AI automation agency website for Indian businesses, starting with coaching institutes. Built with Next.js (App Router), TypeScript and Tailwind CSS. This is a completely independent project — it does not touch, import or modify any existing GServ marketplace repository, deployment, Supabase project or environment variables.

## Pages

| Route | Page |
|---|---|
| `/` | Home — hero, services, benefits, industries, How It Works, Why Choose GServ AI, Pricing, demo enquiry form |
| `/services` | WhatsApp AI Automation, AI Lead Management, AI Customer Support, Social Media Marketing Automation, Business Workflow Automation, Website Enquiry Automation |
| `/industries` | Coaching Institutes (featured, first focus), Educational Centres, Real Estate, Clinics, Automobile, Retail, Service, Other Small Businesses |
| `/about` | About GServ AI |
| `/contact` | Enquiry form |
| `/demo` | Book a Free Demo form |
| `/privacy` | Privacy Policy |
| `/terms` | Terms and Conditions |

Header navigation: Home | Services | Industries | About Us | Contact, plus a prominent **GET A FREE DEMO** button (`/demo`). Footer on every page.

## Features

- Brand colours: Navy `#10243A`, Electric Blue `#2563EB`, Teal `#14B8A6`, White, Light Grey `#F3F6FA`; Montserrat headings, Inter body (via `next/font/google`)
- Real logo from the approved brand board (`public/logo-horizontal.png` in the header, `public/logo-icon.png` in the footer/favicon/Open Graph, `public/og-image.png` for sharing) — the logo was cropped, not redesigned
- No fake testimonials, fake customer logos or fabricated statistics anywhere
- No invented contact details — enquiries go through the forms only
- Pricing: Starter / Professional / Premium, all "Contact for Pricing" (no fixed prices)
- Shared enquiry form (`src/components/EnquiryForm.tsx`) on Home, Contact and Demo: name, business name, mobile, email, business type, service, message
- Server validation in `src/app/api/enquiry/route.ts`: required fields, valid email, Indian mobile (10 digits starting 6–9), allowed business-type/service values, 1,000-character message limit, honeypot spam field, clear success/error messages
- SEO: per-page titles/descriptions, Open Graph + Twitter metadata, `sitemap.ts` (`/sitemap.xml`), `robots.ts` (`/robots.txt`), clean URLs, accessible skip-link and nav labels
- Responsive desktop / tablet / mobile; lightweight CSS/SVG hero illustration only (no heavy images)

## Run locally

```bash
npm install
npm run dev    # http://localhost:3000
npm run build  # production build
npm start      # serve the production build
```

## Deploy (needs user approval — not done here)

1. Create a **new** GitHub repository named `gserv-ai-agency` and push this folder to it.
2. In Vercel, import that new repository as a new Next.js project and deploy. No environment variables are required for the frontend alone; the Phase 1 Supabase variables (see below) are required before enquiries are stored.
3. Do **not** connect the custom domain `ai.gserv.in` or change any DNS records without the owner's approval.

## Phase 1 — Backend: Supabase enquiries (scaffolded, not yet connected)

Status: the code is ready, but **no Supabase project exists yet and no keys are in the code**. Until the steps below are done, `POST /api/enquiry` keeps its temporary behaviour (validate + log + return success) and enquiries are **not stored**.

### Step 1 — Create a NEW Supabase project (owner only)
1. Go to https://supabase.com/dashboard and create a new project named `gserv-ai-agency`.
2. Choose the region closest to India — Mumbai (`ap-south-1`) if available, otherwise Singapore (`ap-southeast-1`).
3. Use the free plan. Set a strong database password and store it in a password manager.
4. **Do NOT use or modify the existing GServ marketplace Supabase project.** This is a completely separate project.

### Step 2 — Run the migrations (in order)
1. In the new project, open **SQL Editor → New query**.
2. Paste the contents of `supabase/migrations/0001_create_enquiries.sql` and run it.
3. Then paste the contents of `supabase/migrations/0002_tighten_enquiries_rls.sql` and run it. This drops the broad "any authenticated user" policies from 0001 and replaces them with admin-only policies backed by a database allow-list table `public.admins` (checked via a `SECURITY DEFINER` function `public.is_admin()`). Anon INSERT-only is unchanged; there is still no DELETE policy.
4. Verify in **Table Editor** that `public.enquiries` exists with columns `id, customer_name, business_name, mobile_number, email, business_type, interested_service, message, internal_notes, status, created_at, updated_at`, default status `New`, Row Level Security enabled, and policies: anon INSERT only; admins (email in `public.admins`) SELECT/UPDATE only; no DELETE. Verify `public.admins` exists with columns `email, created_at` and RLS enabled with no direct-access policies.

### Step 3 — Set environment variables in Vercel (owner only)
In the Vercel project → **Settings → Environment Variables**, add for Production (and Preview, if testing there):
- `NEXT_PUBLIC_SUPABASE_URL` — from Supabase **Settings → API → Project URL**
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` — from Supabase **Settings → API → anon / public key**
- `SUPABASE_SERVICE_ROLE_KEY` — from Supabase **Settings → API → service_role key**. **Server-only: never put this in frontend code, never expose it in the browser, never commit it.**

Then redeploy in Vercel so the new variables take effect. Once they are set, the API route inserts every validated enquiry into `enquiries` and returns a 500 error (never a false success) if the insert fails.

### Step 4 — First admin user + admins table row (for Phase 4)
1. In the new Supabase project → **Authentication → Users → Add user**, create the owner's admin account (email + strong password, confirm the email). Do not share the password in chat.
2. In **SQL Editor**, run: `insert into public.admins (email) values ('owner@example.com');` — replacing the email with the admin Auth user's email, exactly as typed. Until this row exists, even the owner cannot read enquiries (safe default). The same email must also be in the `ADMIN_EMAILS` env var in Vercel — both checks (database allow-list and app allow-list) must pass for the dashboard to work.

### Enquiry form — current behaviour
The enquiry API (`POST /api/enquiry`) validates submissions (name, business, Indian mobile, email, business type, service, 1,000-character message limit, honeypot). With Supabase configured it saves to `public.enquiries`; without it, validated enquiries are logged to the server console only and are not stored.

Do not add API keys, passwords or tokens to the code. Use Vercel environment variables if a service is ever connected. Resend email notifications (Phase 3) are **scaffolded but not wired or sent** — `src/lib/email.ts` (`sendEnquiryNotification()`) returns `{ sent: false, reason: 'not-configured' }` unless `RESEND_API_KEY` and `ENQUIRY_NOTIFY_EMAIL` are both set, and it is not called from the enquiry API route yet. The owner must first provide the official receiving email address and approve Resend (free tier) before Phase 3 is enabled.

## Phases 2, 4, 5 — Rate limiting, admin dashboard, security (scaffolded, not yet connected)

Status: the code is ready locally and `npm run build` passes, but **no Supabase project exists yet, so nothing here can be tested against a real database**. The owner is creating the new free Supabase project themselves. Do not deploy or claim any of this works until the steps in Phase 1 are done and the tests below pass.

### What is ready locally
- **Rate limiting (Phase 2/5)** — `src/lib/rate-limit.ts`: max 5 enquiry submissions per IP per 10 minutes; over the limit the API returns HTTP 429. In-memory and per server instance on Vercel, so this is best-effort, not a distributed limit.
- **Duplicate / spam protection (Phase 2)** — in `POST /api/enquiry`: the same email + mobile within 10 minutes is rejected with HTTP 409. The honeypot field still returns a fake success to bots. The duplicate check only runs when Supabase is configured; without it, it is skipped and noted in the code.
- **Admin dashboard (Phase 4)** — `/admin` (server page, redirects to `/admin/login` without a session), `/admin/login` (email + password via Supabase Auth), and `src/components/AdminDashboard.tsx`: view all enquiries, search by name/business/email/mobile/message, filter by status / business type / service, update status (New, Contacted, Demo Scheduled, Interested, Converted, Lost), add internal notes, see enquiry dates, paginate, and log out. Admin data flows through `/api/admin/enquiries` (GET list, PATCH update) — the dashboard never talks to Supabase directly and never sees a key.
- **Route guard (Phase 5)** — `src/proxy.ts` (Next.js 16 renamed `middleware` to `proxy`): `/admin/*` except `/admin/login` redirects to the login page when no Supabase auth cookie is present. This is a lightweight presence check only — the real session check (`supabase.auth.getUser()` + allow-list) happens in the admin page and API routes.
- **Admin allow-list (Phase 4/5)** — `ADMIN_EMAILS` env var (comma-separated admin emails) is enforced in the admin login route, the admin page and the admin API routes. If it is not set, any authenticated user can access the dashboard and the pages show a warning banner.
- **RLS tightening (Phase 5)** — `supabase/migrations/0002_tighten_enquiries_rls.sql`: creates `public.admins` (email PK), a `SECURITY DEFINER` `public.is_admin()` function, drops the broad authenticated policies from 0001, and adds admin-only SELECT/UPDATE policies on `public.enquiries`. Anon INSERT-only unchanged, no DELETE policy. Must be run in the new project after 0001, and the admin's email inserted into `public.admins`.
- **Resend scaffolding (Phase 3, disabled)** — `src/lib/email.ts` exports `sendEnquiryNotification()`, which returns `{ sent: false, reason: 'not-configured' }` unless `RESEND_API_KEY` and `ENQUIRY_NOTIFY_EMAIL` are both set; when set it sends via Resend to the official receiving email with subject "New GServ AI enquiry — <business name>" and a plain-text body with all enquiry fields. It is not called from the enquiry API route yet, and no key is in the code.

### What is NOT done yet — do not call the dashboard secure until these are done
- **RLS tightening is written but not run.** Migration `0002_tighten_enquiries_rls.sql` replaces the broad authenticated policies with admin-only policies backed by `public.admins` + `public.is_admin()`. Until it is run in the new Supabase project (Step 2 above), the 0001 policies still allow any authenticated user to read/update. Do not describe the dashboard as admin-only until 0002 has been run.
- **No Supabase project / admin user exists yet.** The owner is creating the new free Supabase project themselves. Then create an admin Auth user, insert their email into `public.admins` (SQL Editor), and set `ADMIN_EMAILS` to that email in Vercel.
- **Resend is scaffolded, NOT connected (Phase 3).** `src/lib/email.ts` is ready and the `resend` package is installed, but no email is sent and the helper is not called from the enquiry route. The owner must provide the official receiving email address first, and Resend setup needs owner approval (free tier) before it is enabled. Env vars when approved: `RESEND_API_KEY` (server-only) and `ENQUIRY_NOTIFY_EMAIL`.
- **Live testing is not done.** After connecting Supabase: submit a real form and confirm the row appears in Supabase; submit the same email + mobile twice within 10 minutes and confirm the second is rejected; submit 6 times quickly and confirm a 429; sign in as admin and confirm the dashboard lists, filters and updates enquiries; sign out and confirm `/admin` redirects to login; try a non-admin account and confirm it is rejected (both the dashboard and a direct Supabase query should refuse it).

### Extra env var for the admin dashboard
In Vercel → Settings → Environment Variables, add alongside the Phase 1 variables:
- `ADMIN_EMAILS` — comma-separated admin email addresses, e.g. `owner@example.com`. Server-only; never put it in frontend code.

## Estimated recurring cost

- **₹0/month to start**: Vercel Hobby (free) hosting + GitHub free repository + this codebase. No paid service is used.
- Optional later: custom domain registration/renewal (price depends on registrar) and any form/email service only if the owner chooses a paid tier.
