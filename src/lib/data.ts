export const SITE_NAME = "GServ AI";
export const TAGLINE = "Automate Smarter. Grow Faster.";

export type Service = {
  slug: string;
  title: string;
  short: string;
  what: string;
  benefits: string[];
};

export const SERVICES: Service[] = [
  {
    slug: "whatsapp-ai-automation",
    title: "WhatsApp AI Automation",
    short: "Instant, helpful replies to customer messages on WhatsApp — even outside working hours.",
    what: "An AI assistant that answers common customer questions on WhatsApp, shares course or service details, collects enquiry information and hands over to your team when a human is needed. It works from the questions and answers your business already uses.",
    benefits: [
      "No enquiry left waiting for a reply",
      "Faster first response, day and night",
      "Your team spends time on serious enquiries, not repeated questions",
      "Every conversation starts with the details you need",
    ],
  },
  {
    slug: "ai-lead-management",
    title: "AI Lead Management",
    short: "Capture every enquiry, organise it, and follow up before it goes cold.",
    what: "AI helps capture enquiries from your website, WhatsApp and other channels, organises them in one place, asks the right follow-up questions and reminds your team to act — so no lead is lost in a chat thread or a notebook.",
    benefits: [
      "Every enquiry captured and organised",
      "Faster follow-up on new leads",
      "Clear view of which enquiries need attention",
      "Less manual data entry for your team",
    ],
  },
  {
    slug: "ai-customer-support",
    title: "AI Customer Support",
    short: "Helpful answers to everyday customer questions, with a smooth handover to your team.",
    what: "An AI support assistant trained on your own FAQs, timings, fees and policies. It answers routine questions instantly and passes complex or sensitive questions to a person, with the full conversation included.",
    benefits: [
      "Instant answers to routine questions",
      "Consistent, accurate information every time",
      "Fewer interruptions for your team",
      "Human help when it really matters",
    ],
  },
  {
    slug: "social-media-marketing-automation",
    title: "Social Media Marketing Automation",
    short: "Stay visible on social media without spending hours on it every day.",
    what: "Automation that helps plan, schedule and publish your social media content, respond to common comments and messages, and keep your pages active and consistent — while your team approves what goes out.",
    benefits: [
      "Consistent posting without daily effort",
      "Faster replies to comments and messages",
      "More time for teaching, selling and serving customers",
      "A regular presence that builds trust",
    ],
  },
  {
    slug: "business-workflow-automation",
    title: "Business Workflow Automation",
    short: "Connect the repetitive steps in your daily work so they run by themselves.",
    what: "We map the repetitive tasks in your business — enquiry handling, reminders, follow-ups, record-keeping — and automate the steps that do not need a human decision, using tools your team already uses where possible.",
    benefits: [
      "Less copy-paste and manual work",
      "Fewer missed follow-ups and reminders",
      "The same process followed every time",
      "More time for customers, not admin",
    ],
  },
  {
    slug: "website-enquiry-automation",
    title: "Website Enquiry Automation",
    short: "Turn website visitors into organised enquiries, automatically.",
    what: "An AI assistant on your website that answers visitor questions, collects enquiry details and sends them to your team in an organised way — so a visitor at 11 pm gets a helpful reply and becomes a lead, not a missed opportunity.",
    benefits: [
      "Visitors get answers immediately",
      "Enquiries arrive complete and organised",
      "Works outside your working hours",
      "Less back-and-forth to get basic details",
    ],
  },
  {
    slug: "website-creation",
    title: "Website Creation for Businesses",
    short: "A fast, mobile-friendly website for your business — built for you, ready to bring in enquiries.",
    what: "We design and build a complete website for your business — your services, prices, photos, contact details and enquiry form — so customers can find you on Google, understand what you offer, and contact you easily. It works on phones, tablets and computers, and loads fast.",
    benefits: [
      "Your business looks professional online",
      "Customers find your services, prices and contact details in one place",
      "Works well on phones, where most customers browse",
      "Built-in enquiry form so visitors can contact you directly",
      "Fully automated with AI integration",
    ],
  },
];

export type Industry = {
  name: string;
  description: string;
  examples: string[];
  featured?: boolean;
};

export const INDUSTRIES: Industry[] = [
  {
    name: "Coaching Institutes",
    featured: true,
    description:
      "Our first focus. Coaching institutes receive a large number of enquiries about courses, batches, fees and timings — often on WhatsApp, at all hours. GServ AI helps answer those questions instantly, collect student details and follow up with interested students, so admissions teams spend their time on serious aspirants instead of repeating the same answers.",
    examples: ["Instant answers on courses, fees and batches", "Enquiry and admission follow-up", "Batch and class reminders"],
  },
  {
    name: "Educational Centres",
    description:
      "Schools, training centres and academies can automate admission enquiries, parent questions and reminders, and keep communication organised across classes and batches.",
    examples: ["Admission enquiry handling", "Parent communication", "Class and fee reminders"],
  },
  {
    name: "Real Estate Agencies",
    description:
      "Respond to property enquiries quickly, share relevant listings and details, and follow up with buyers and tenants before they move on to another agent.",
    examples: ["Property enquiry replies", "Site-visit scheduling support", "Buyer follow-up"],
  },
  {
    name: "Clinics",
    description:
      "Help patients with common questions about timings, services and appointments, and send reminders — while your staff focuses on care, not phone calls.",
    examples: ["Appointment enquiry handling", "Timings and services information", "Appointment reminders"],
  },
  {
    name: "Automobile Businesses",
    description:
      "Dealerships, garages and service centres can answer service and price enquiries, book service slots and remind customers about servicing and follow-ups.",
    examples: ["Service booking enquiries", "Price and service information", "Service reminders"],
  },
  {
    name: "Retail Businesses",
    description:
      "Shops and small retailers can answer product and availability questions, share offers and keep in touch with customers without extra staff.",
    examples: ["Product and stock enquiries", "Offers and updates", "Customer follow-up"],
  },
  {
    name: "Service Businesses",
    description:
      "Salons, repair services, consultants and other service providers can handle booking enquiries, confirm appointments and follow up with customers automatically.",
    examples: ["Booking enquiries", "Appointment confirmations", "Customer reminders"],
  },
  {
    name: "Other Small Businesses",
    description:
      "Any small business that answers the same customer questions every day can benefit — if you spend time on enquiries, follow-ups or reminders, automation can help.",
    examples: ["Enquiry handling", "Follow-up reminders", "Everyday customer questions"],
  },
];

export type PricingPlan = {
  name: string;
  description: string;
  features: string[];
  bestFor: string;
};

export const PRICING: PricingPlan[] = [
  {
    name: "Starter",
    description: "For a small business getting started with automation.",
    bestFor: "Single service, one channel",
    features: [
      "One automation service",
      "Enquiry form and demo setup",
      "Basic configuration for your business",
      "Email support during setup",
    ],
  },
  {
    name: "Professional",
    description: "For a growing business that wants automation across enquiries and support.",
    bestFor: "Most growing businesses",
    features: [
      "Up to three automation services",
      "WhatsApp and website enquiry automation",
      "Lead follow-up and reminders",
      "Priority support during setup",
    ],
  },
  {
    name: "Premium",
    description: "For a business that wants automation across its daily operations.",
    bestFor: "Full operations automation",
    features: [
      "All automation services",
      "Custom workflows for your business",
      "Multiple channels and teams",
      "Dedicated onboarding support",
    ],
  },
];

export const BUSINESS_TYPES = [
  "Coaching Institute",
  "Educational Centre",
  "Real Estate Agency",
  "Clinic",
  "Automobile Business",
  "Retail Business",
  "Service Business",
  "Other Small Business",
];

export const SERVICE_OPTIONS = [
  ...SERVICES.map((s) => s.title),
  "Not sure yet — need guidance",
];
