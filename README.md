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
2. In Vercel, import that new repository as a new Next.js project and deploy. No environment variables are required.
3. Do **not** connect the custom domain `ai.gserv.in` or change any DNS records without the owner's approval.

## Enquiry form — remaining config (optional)

The enquiry API (`POST /api/enquiry`) validates submissions and returns a success response, but **does not store them anywhere yet** — by design, no Supabase project, paid service or API key is connected. Validated enquiries are logged to the server console only.

To receive enquiries in production, connect one free option later (owner approval required before adding any service or key), for example:
- A free form endpoint (e.g. Formspree / Web3Forms free tier) called from the form, or
- A free email service, or a **new, separate** database — never the existing GServ marketplace Supabase project.

Do not add API keys, passwords or tokens to the code. Use Vercel environment variables if a service is ever connected.

## Estimated recurring cost

- **₹0/month to start**: Vercel Hobby (free) hosting + GitHub free repository + this codebase. No paid service is used.
- Optional later: custom domain registration/renewal (price depends on registrar) and any form/email service only if the owner chooses a paid tier.
