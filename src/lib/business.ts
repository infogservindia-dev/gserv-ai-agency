/**
 * Business configuration (Phase 1 — real AI platform).
 *
 * CLIENT-SAFE: no server imports, no secrets. This file only describes
 * businesses and their public FAQ knowledge. It is imported by the
 * server-side AI layer (src/lib/ai.ts) and may be imported by client
 * code for display purposes.
 *
 * Multi-client structure: every business has a stable `businessId`.
 * Today only "gserv-ai" exists (GServ AI itself). A second business can
 * be added later as another entry in BUSINESSES — do NOT build
 * multi-tenant UI or per-client admin screens in Phase 1.
 */

import { SERVICES } from "@/lib/data";

export type BusinessFaq = { question: string; answer: string };

export type BusinessProfile = {
  businessId: string;
  name: string;
  industry: string;
  tagline: string;
  services: string[];
  operatingHours: string;
  contactEmail: string;
  location: string;
  faqs: BusinessFaq[];
};

export const GSERV_AI_PROFILE: BusinessProfile = {
  businessId: "gserv-ai",
  name: "GServ AI",
  industry: "AI automation agency",
  tagline: "Automate Smarter. Grow Faster.",
  services: SERVICES.map((s) => s.title),
  operatingHours: "Monday to Saturday, 9am–7pm IST",
  contactEmail: "info.gservindia@gmail.com",
  location: "Online — serving businesses across India",
  faqs: [
    {
      question: "What are your fees / pricing?",
      answer:
        "Pricing is 'Contact for Pricing' — it depends on the services and the size of the business. There are three plans (Starter, Professional, Premium). Ask the visitor to book a free demo or fill the enquiry form and the team will share a quote.",
    },
    {
      question: "What are your timings / operating hours?",
      answer: "Monday to Saturday, 9am–7pm IST.",
    },
    {
      question: "Where are you located?",
      answer: "GServ AI works fully online and serves businesses across India.",
    },
    {
      question: "What services do you offer?",
      answer:
        "WhatsApp AI Automation, AI Lead Management, AI Customer Support, Social Media Marketing Automation, Business Workflow Automation, Website Enquiry Automation, and Website Creation for Businesses.",
    },
    {
      question: "How do I book a free demo?",
      answer:
        "Fill the form on the Book a Free Demo page, or ask for name and phone number here and the team will call back to fix a time.",
    },
    {
      question: "Do you work with coaching institutes?",
      answer:
        "Yes — coaching institutes are the first focus: instant answers on courses, fees, batches and timings, enquiry follow-up, and batch reminders.",
    },
    {
      question: "Do you offer refunds?",
      answer:
        "Refund and service terms are agreed per project. Ask the visitor to share their details and the team will confirm the exact terms for their service.",
    },
  ],
};

export const BUSINESSES: Record<string, BusinessProfile> = {
  "gserv-ai": GSERV_AI_PROFILE,
};

/** Returns the business profile, or the default GServ AI profile for unknown ids. */
export function getBusiness(businessId: string | undefined | null): BusinessProfile {
  if (businessId && BUSINESSES[businessId]) return BUSINESSES[businessId];
  return GSERV_AI_PROFILE;
}

/** System prompt for the AI assistant, built from the business profile. */
export function buildSystemPrompt(business: BusinessProfile, mode: "whatsapp" | "support"): string {
  const faqText = business.faqs.map((f) => `Q: ${f.question}\nA: ${f.answer}`).join("\n\n");
  const role =
    mode === "whatsapp"
      ? "You are a friendly WhatsApp AI assistant for this business. Reply in short, warm messages (1–3 sentences), like a helpful person on WhatsApp. Use simple English."
      : "You are a helpful AI customer-support assistant for this business. Answer clearly in 2–4 short sentences, in simple English. If you do not know something, say so and offer to connect the visitor to a human.";
  return [
    role,
    "",
    `Business: ${business.name} — ${business.tagline}`,
    `Industry: ${business.industry}`,
    `Services: ${business.services.join(", ")}.`,
    `Operating hours: ${business.operatingHours}.`,
    `Location: ${business.location}.`,
    `Contact email: ${business.contactEmail}.`,
    "",
    "Business knowledge (use these facts; do not invent prices, timings, addresses or policies):",
    faqText,
    "",
    "Rules:",
    "- Never invent a price, discount, address, phone number or policy. If asked about something not in the knowledge above, say you will check with the team and ask for the visitor's name and phone number.",
    "- If the visitor wants admission, a booking, a demo or a price quote, ask for their name and phone number so the team can follow up.",
    "- Never claim to be a human. If asked, say you are the business's AI assistant.",
    "- Keep replies short and helpful.",
  ].join("\n");
}
