"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { SERVICES } from "@/lib/data";

/* ------------------------------------------------------------------ */
/* Shared bits                                                         */
/* ------------------------------------------------------------------ */

function DemoBadge() {
  return (
    <p className="inline-block rounded-full bg-teal/10 px-3 py-1 text-xs font-bold text-teal-700">
      Demo — simulated example
    </p>
  );
}

function SampleBadge() {
  return (
    <p className="inline-block rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-800">
      SAMPLE DATA — fictional, for demonstration only
    </p>
  );
}

function ResetButton({ onReset, label = "Reset demo" }: { onReset: () => void; label?: string }) {
  return (
    <button
      type="button"
      onClick={onReset}
      className="rounded-full border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-navy transition hover:border-electric hover:text-electric"
    >
      ↺ {label}
    </button>
  );
}

/* Honest note used by the simulated tabs: the real functionality lives
   in the admin dashboard; this page only shows a labelled simulation. */
function AdminNote({ children }: { children: string }) {
  return (
    <div className="mt-5 rounded-2xl border border-slate-200 bg-mist p-4">
      <p className="text-sm leading-relaxed text-navy">{children}</p>
      <Link
        href="/admin"
        className="mt-3 inline-block rounded-full bg-navy px-5 py-2 text-xs font-bold text-white transition hover:bg-navy-dark"
      >
        Open admin dashboard
      </Link>
    </div>
  );
}

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
        } catch {
          const el = document.createElement("textarea");
          el.value = text;
          document.body.appendChild(el);
          el.select();
          document.execCommand("copy");
          document.body.removeChild(el);
        }
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      }}
      className="rounded-full bg-navy px-5 py-2 text-xs font-bold text-white transition hover:bg-navy-dark"
    >
      {copied ? "Copied ✓" : "Copy text"}
    </button>
  );
}

/* ------------------------------------------------------------------ */
/* A. AI WhatsApp Assistant                                            */
/* ------------------------------------------------------------------ */

type ChatMsg = { from: "visitor" | "ai"; text: string };

const WHATSAPP_SUGGESTIONS = [
  "What are your fees?",
  "What are your timings?",
  "Which batches are available?",
  "How do I take admission?",
  "Where are you located?",
  "Do you have a discount?",
  "I want to book an appointment",
  "I want to join",
];

const WHATSAPP_GREETING: ChatMsg = {
  from: "ai",
  text: "Hello! This is a demo of an AI assistant on WhatsApp. Ask me about fees, timings, batches, admission, location or discounts — or say \"I want to book an appointment\".",
};

type AiMode = "demo" | "live";

function ModeBadge({ mode }: { mode: AiMode }) {
  return mode === "live" ? (
    <p className="inline-block rounded-full bg-teal/10 px-3 py-1 text-xs font-bold text-teal-700">
      ● LIVE AI — real AI answers
    </p>
  ) : (
    <p className="inline-block rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-800">
      DEMO MODE — simulated answers
    </p>
  );
}

type AiChatResponse = {
  ok?: boolean;
  mode?: AiMode;
  reply?: string;
  error?: string;
  code?: string;
};

/** POST a chat message to the server-side AI route. Returns null on transport failure. */
async function askAi(args: {
  mode: "whatsapp" | "support";
  message: string;
  history: ChatMsg[];
}): Promise<AiChatResponse | null> {
  try {
    const res = await fetch("/api/ai/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        mode: args.mode,
        businessId: "gserv-ai",
        message: args.message,
        history: args.history.map((m) => ({ role: m.from === "ai" ? "assistant" : "user", content: m.text })),
      }),
    });
    return (await res.json()) as AiChatResponse;
  } catch {
    return null;
  }
}

function WhatsAppDemo() {
  const [messages, setMessages] = useState<ChatMsg[]>([WHATSAPP_GREETING]);
  const [input, setInput] = useState("");
  const [typing, setTyping] = useState(false);
  const [awaitingSlot, setAwaitingSlot] = useState(false);
  // "demo" until the server says otherwise — never claim LIVE AI unproven.
  const [aiMode, setAiMode] = useState<AiMode>("demo");
  const [aiNote, setAiNote] = useState("");
  const timers = useRef<number[]>([]);

  useEffect(() => {
    const held = timers.current;
    return () => held.forEach((t) => window.clearTimeout(t));
  }, []);

  const reset = () => {
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current.length = 0;
    setMessages([WHATSAPP_GREETING]);
    setInput("");
    setTyping(false);
    setAwaitingSlot(false);
    setAiNote("");
  };

  const send = async (text: string) => {
    const q = text.trim();
    if (!q || typing) return;
    const updated = [...messages, { from: "visitor" as const, text: q }];
    setMessages(updated);
    setInput("");
    setTyping(true);
    setAiNote("");
    const lower = q.toLowerCase();
    // The trial-class booking flow stays a local simulation — it is a
    // demo booking, not a real booking.
    if (awaitingSlot && (lower.includes("morning") || lower.includes("evening"))) {
      const slot = lower.includes("morning") ? "morning (8am–12pm)" : "evening (4pm–8pm)";
      const reply = `Done — your free trial class is booked for tomorrow, ${slot}. We will send a reminder on WhatsApp before the class. See you there! (Simulated booking.)`;
      setAwaitingSlot(false);
      const t = window.setTimeout(() => {
        setMessages((m) => [...m, { from: "ai", text: reply }]);
        setTyping(false);
      }, 800);
      timers.current.push(t);
      return;
    }
    if (
      lower.includes("book") &&
      (lower.includes("appointment") || lower.includes("slot") || lower.includes("trial") || lower.includes("demo") || lower.includes("class"))
    ) {
      const reply =
        "Sure! I can book your free trial class. We have a morning slot (8am–12pm) and an evening slot (4pm–8pm) tomorrow. Which one would you like — morning or evening?";
      setAwaitingSlot(true);
      const t = window.setTimeout(() => {
        setMessages((m) => [...m, { from: "ai", text: reply }]);
        setTyping(false);
      }, 800);
      timers.current.push(t);
      return;
    }
    // Real path: server-side AI only. There is NO canned fallback —
    // if Gemini is unavailable the server returns an honest error
    // and we show that error instead of a fake AI answer.
    const data = await askAi({ mode: "whatsapp", message: q, history: updated });
    if (data?.ok && data.reply) {
      if (data.mode) setAiMode(data.mode);
      setMessages((m) => [...m, { from: "ai", text: data.reply as string }]);
    } else {
      const errorText =
        data?.error || "The AI service is unavailable right now. Please try again in a few minutes.";
      setAiNote(errorText);
      setMessages((m) => [...m, { from: "ai", text: `Sorry — ${errorText}` }]);
    }
    setTyping(false);
  };

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="flex flex-wrap gap-2">
          <DemoBadge />
          <ModeBadge mode={aiMode} />
        </span>
        <ResetButton onReset={reset} label="Reset conversation" />
      </div>
      <p className="mt-3 text-sm leading-relaxed text-muted">
        Type a question below, or tap a suggestion. The AI replies instantly — even outside working hours. Try asking
        to book an appointment, and pick a morning or evening slot.
      </p>
      {aiNote && (
        <p className="mt-2 text-xs font-bold text-amber-700" role="status">
          {aiNote}
        </p>
      )}
      <div className="mt-4 overflow-hidden rounded-3xl border border-slate-200 bg-[#e7f6ec] shadow-sm">
        <div className="bg-[#075e54] px-4 py-2.5 text-sm font-bold text-white">WhatsApp — Example Business</div>
        <div className="flex h-72 flex-col gap-2 overflow-y-auto bg-[#ece5dd] p-3" aria-live="polite">
          {messages.map((m, i) => (
            <div
              key={i}
              className={`max-w-[85%] rounded-2xl px-3 py-2 text-sm leading-relaxed shadow-sm ${
                m.from === "visitor"
                  ? "self-end rounded-br-sm bg-[#dcf8c6] text-slate-800"
                  : "self-start rounded-bl-sm bg-white text-slate-800"
              }`}
            >
              {m.text}
            </div>
          ))}
          {typing && (
            <div className="self-start rounded-2xl rounded-bl-sm bg-white px-3 py-2 text-sm text-muted shadow-sm">
              <span className="inline-block animate-pulse">typing…</span>
            </div>
          )}
        </div>
        <div className="border-t border-slate-200 bg-white p-3">
          <div className="flex flex-wrap gap-2">
            {WHATSAPP_SUGGESTIONS.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => send(s)}
                className="rounded-full border border-teal bg-white px-3 py-1.5 text-xs font-bold text-teal-700 transition hover:bg-teal/10"
              >
                {s}
              </button>
            ))}
          </div>
          <div className="mt-3 flex gap-2">
            <label htmlFor="whatsapp-input" className="sr-only">
              Type your question
            </label>
            <input
              id="whatsapp-input"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && send(input)}
              placeholder="Type your question…"
              className="flex-1 rounded-full border border-slate-300 bg-white px-4 py-2.5 text-sm text-navy outline-none focus:border-teal"
            />
            <button
              type="button"
              onClick={() => send(input)}
              className="rounded-full bg-[#25d366] px-5 py-2.5 text-sm font-bold text-white transition hover:opacity-90"
            >
              Send
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* B. AI Lead Generation                                               */
/* ------------------------------------------------------------------ */

const LEAD_NICHES = ["Coaching Institute", "Boutique", "Salon", "Clinic", "Real Estate"] as const;
const LEAD_AUDIENCES = ["Students & parents", "Local shoppers", "Patients", "Home buyers", "Working professionals"] as const;

type LeadStage = "New" | "Contacted" | "Qualified";
type SampleLead = {
  id: number;
  name: string;
  business: string;
  industry: string;
  contact: string;
  score: number;
  stage: LeadStage;
};

const LEAD_POOLS: Record<string, Array<{ name: string; business: string; industry: string }>> = {
  "Coaching Institute": [
    { name: "Aarav Patel", business: "Bright Minds Academy", industry: "Coaching" },
    { name: "Riya Sharma", business: "Excel Learning Centre", industry: "Coaching" },
    { name: "Kabir Singh", business: "Rankers Institute", industry: "Coaching" },
    { name: "Ananya Iyer", business: "Future Scholars Hub", industry: "Coaching" },
    { name: "Rohan Verma", business: "Success Point Classes", industry: "Coaching" },
    { name: "Meera Nair", business: "Topper's Choice Academy", industry: "Coaching" },
  ],
  Boutique: [
    { name: "Sana Sheikh", business: "Thread & Style Boutique", industry: "Fashion" },
    { name: "Pooja Desai", business: "Elegant Stitches", industry: "Fashion" },
    { name: "Kavya Reddy", business: "The Fashion Loft", industry: "Fashion" },
    { name: "Nisha Gupta", business: "Style Studio", industry: "Fashion" },
    { name: "Farah Khan", business: "Drape & Design", industry: "Fashion" },
    { name: "Ishita Bose", business: "Weave & Wear", industry: "Fashion" },
  ],
  Salon: [
    { name: "Arjun Mehta", business: "Glow & Style Salon", industry: "Beauty" },
    { name: "Tara Kapoor", business: "Luxe Hair Studio", industry: "Beauty" },
    { name: "Vikram Rao", business: "The Grooming Club", industry: "Beauty" },
    { name: "Simran Kaur", business: "Blush Beauty Bar", industry: "Beauty" },
    { name: "Aditya Jain", business: "Urban Cuts Salon", industry: "Beauty" },
    { name: "Neha Malhotra", business: "Radiance Salon & Spa", industry: "Beauty" },
  ],
  Clinic: [
    { name: "Dr. Sneha Kulkarni", business: "Care First Clinic", industry: "Healthcare" },
    { name: "Dr. Amit Joshi", business: "Wellness Point Clinic", industry: "Healthcare" },
    { name: "Dr. Divya Menon", business: "Healthy Life Centre", industry: "Healthcare" },
    { name: "Dr. Rahul Khanna", business: "City Care Clinic", industry: "Healthcare" },
    { name: "Dr. Priya Nambiar", business: "Smile Dental Care", industry: "Healthcare" },
    { name: "Dr. Karan Shah", business: "Physio Plus Clinic", industry: "Healthcare" },
  ],
  "Real Estate": [
    { name: "Suresh Agarwal", business: "Prime Properties", industry: "Real Estate" },
    { name: "Lakshmi Venkat", business: "Dream Homes Realty", industry: "Real Estate" },
    { name: "Mohammed Asif", business: "City Spaces Realty", industry: "Real Estate" },
    { name: "Geeta Pillai", business: "Urban Nest Properties", industry: "Real Estate" },
    { name: "Harish Chandra", business: "Keystone Realty", industry: "Real Estate" },
    { name: "Zoya Ahmed", business: "Skyline Homes", industry: "Real Estate" },
  ],
};

const CONTACT_STATUSES = ["WhatsApp", "Call", "Website form", "Instagram DM"] as const;
const STAGE_ORDER: LeadStage[] = ["New", "Contacted", "Qualified"];
const STAGE_STYLE: Record<LeadStage, string> = {
  New: "bg-slate-200 text-slate-600",
  Contacted: "bg-amber-100 text-amber-700",
  Qualified: "bg-teal/10 text-teal-700",
};

function LeadGenDemo() {
  const [niche, setNiche] = useState<(typeof LEAD_NICHES)[number]>("Coaching Institute");
  const [audience, setAudience] = useState<(typeof LEAD_AUDIENCES)[number]>("Students & parents");
  const [leads, setLeads] = useState<SampleLead[]>([]);
  const [generation, setGeneration] = useState(0);
  const [generating, setGenerating] = useState(false);
  // Real lead capture (saved in the database, not a sample).
  const [leadName, setLeadName] = useState("");
  const [leadPhone, setLeadPhone] = useState("");
  const [leadBusiness, setLeadBusiness] = useState("");
  const [leadService, setLeadService] = useState<string>(SERVICES[1].title);
  const [leadBusy, setLeadBusy] = useState(false);
  const [leadError, setLeadError] = useState("");
  const [leadSaved, setLeadSaved] = useState<null | {
    id: string;
    name: string;
    status: string;
    mode: "live" | "demo";
    stored: boolean;
  }>(null);
  const timers = useRef<number[]>([]);

  useEffect(() => {
    const held = timers.current;
    return () => held.forEach((t) => window.clearTimeout(t));
  }, []);

  const reset = () => {
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current.length = 0;
    setLeads([]);
    setGeneration(0);
    setGenerating(false);
    setLeadSaved(null);
    setLeadError("");
  };

  // Submit the visitor's own details as a real lead.
  const submitLead = async (e: React.FormEvent) => {
    e.preventDefault();
    if (leadName.trim().length < 2) {
      setLeadError("Please enter your name.");
      return;
    }
    if (leadPhone.replace(/\D/g, "").length < 10) {
      setLeadError("Please enter a valid phone number.");
      return;
    }
    setLeadError("");
    setLeadBusy(true);
    try {
      const res = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: leadName.trim(),
          phone: leadPhone.trim(),
          business_name: leadBusiness.trim(),
          interested_service: leadService,
          source: "Live Demo",
          businessId: "gserv-ai",
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        mode?: "live" | "demo";
        stored?: boolean;
        lead?: { id: string; name: string; status: string };
        error?: string;
      };
      if (!data.ok || !data.lead) {
        setLeadError(data.error ?? "We could not save your details. Please try again.");
        return;
      }
      setLeadSaved({
        id: data.lead.id,
        name: data.lead.name,
        status: data.lead.status,
        mode: data.mode ?? "demo",
        stored: data.stored ?? false,
      });
    } catch {
      setLeadError("We could not save your details. Please try again.");
    } finally {
      setLeadBusy(false);
    }
  };

  const generate = () => {
    if (generating) return;
    setGenerating(true);
    const t = window.setTimeout(() => {
      const pool = LEAD_POOLS[niche];
      const start = (generation * 5) % pool.length;
      const picked: SampleLead[] = Array.from({ length: 5 }, (_, i) => {
        const p = pool[(start + i) % pool.length];
        return {
          id: generation * 100 + i,
          name: p.name,
          business: p.business,
          industry: p.industry,
          contact: CONTACT_STATUSES[(generation + i) % CONTACT_STATUSES.length],
          score: 62 + ((i * 13 + generation * 7) % 36),
          stage: "New",
        };
      });
      setLeads(picked);
      setGeneration((g) => g + 1);
      setGenerating(false);
    }, 900);
    timers.current.push(t);
  };

  const advance = (id: number) => {
    setLeads((ls) =>
      ls.map((l) => {
        if (l.id !== id) return l;
        const next = STAGE_ORDER[Math.min(STAGE_ORDER.indexOf(l.stage) + 1, STAGE_ORDER.length - 1)];
        return { ...l, stage: next };
      })
    );
  };

  const counts = STAGE_ORDER.map((s) => ({ stage: s, count: leads.filter((l) => l.stage === s).length }));

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <SampleBadge />
        <ResetButton onReset={reset} label="Reset leads" />
      </div>
      <p className="mt-3 text-sm leading-relaxed text-muted">
        Pick a business niche and a target audience, then generate a sample set of qualified leads. These are fictional
        examples — no real personal information is collected or shown.
      </p>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <div>
          <label className="text-sm font-bold text-navy" htmlFor="lead-niche">
            Business niche
          </label>
          <select
            id="lead-niche"
            value={niche}
            onChange={(e) => setNiche(e.target.value as typeof niche)}
            className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-navy outline-none focus:border-teal"
          >
            {LEAD_NICHES.map((n) => (
              <option key={n}>{n}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="text-sm font-bold text-navy" htmlFor="lead-audience">
            Target audience
          </label>
          <select
            id="lead-audience"
            value={audience}
            onChange={(e) => setAudience(e.target.value as typeof audience)}
            className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-navy outline-none focus:border-teal"
          >
            {LEAD_AUDIENCES.map((a) => (
              <option key={a}>{a}</option>
            ))}
          </select>
        </div>
      </div>
      <button
        type="button"
        onClick={generate}
        disabled={generating}
        className="mt-4 rounded-full bg-electric px-7 py-3 text-sm font-bold text-white shadow-md transition hover:bg-electric-dark disabled:opacity-60"
      >
        {generating ? "Finding sample leads…" : leads.length ? "Generate another sample set" : "Generate sample leads"}
      </button>

      {leads.length > 0 && (
        <>
          <div className="mt-6 grid grid-cols-3 gap-3" aria-label="Lead pipeline summary">
            {counts.map((c) => (
              <div key={c.stage} className="rounded-2xl border border-slate-200 bg-mist px-3 py-3 text-center">
                <p className="font-heading text-2xl font-extrabold text-navy">{c.count}</p>
                <p className="text-xs font-bold text-muted">{c.stage}</p>
              </div>
            ))}
          </div>
          <ol className="mt-4 flex flex-wrap items-center gap-2 text-xs font-bold text-muted" aria-label="Pipeline stages">
            {STAGE_ORDER.map((s, i) => (
              <li key={s} className="flex items-center gap-2">
                <span className={`rounded-full px-3 py-1 ${STAGE_STYLE[s]}`}>{s}</span>
                {i < STAGE_ORDER.length - 1 && <span aria-hidden="true">→</span>}
              </li>
            ))}
          </ol>
          <ul className="mt-4 space-y-3">
            {leads.map((l) => (
              <li
                key={l.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:shadow-md"
              >
                <span>
                  <span className="block text-sm font-bold text-navy">
                    {l.name} <span className="font-medium text-muted">— {l.business}</span>
                  </span>
                  <span className="mt-0.5 block text-xs text-muted">
                    {l.industry} • {audience} • via {l.contact}
                  </span>
                </span>
                <span className="flex items-center gap-2">
                  <span className="rounded-full bg-electric/10 px-3 py-1 text-xs font-bold text-electric">
                    Score {l.score}/100
                  </span>
                  <span className={`rounded-full px-3 py-1 text-xs font-bold ${STAGE_STYLE[l.stage]}`}>{l.stage}</span>
                  {l.stage !== "Qualified" && (
                    <button
                      type="button"
                      onClick={() => advance(l.id)}
                      className="rounded-full border border-teal px-3 py-1 text-xs font-bold text-teal-700 transition hover:bg-teal/10"
                    >
                      Advance →
                    </button>
                  )}
                </span>
              </li>
            ))}
          </ul>
        </>
      )}

      {/* Real lead capture — saved in the database, not a sample. */}
      <div className="mt-8 rounded-3xl border border-slate-200 bg-mist p-5">
        <h3 className="font-heading text-base font-bold text-navy">Get leads like these for your business</h3>
        <p className="mt-1 text-xs leading-relaxed text-muted">
          Leave your details and we will save them as a real lead and get in touch. This is not a sample — your
          details go to the GServ AI team.
        </p>
        {leadSaved ? (
          <div className="mt-3 rounded-2xl border border-teal bg-white p-4">
            <p
              className={`mb-3 inline-block rounded-full px-3 py-1 text-xs font-bold ${
                leadSaved.stored ? "bg-teal/10 text-teal-700" : "bg-amber-100 text-amber-800"
              }`}
            >
              {leadSaved.stored ? "LIVE LEAD — saved in the database" : "DEMO LEAD — not stored"}
            </p>
            <p className="text-sm text-navy">
              Thanks, <span className="font-bold">{leadSaved.name}</span> — your details are saved as a{" "}
              <span className="font-bold">{leadSaved.status}</span> lead. Our team will contact you soon.
            </p>
            {!leadSaved.stored && (
              <p className="mt-2 text-xs leading-relaxed text-muted">
                The database is not connected right now, so this lead was not stored. Please try again later or use
                the enquiry form.
              </p>
            )}
            <button
              type="button"
              onClick={() => {
                setLeadSaved(null);
                setLeadName("");
                setLeadPhone("");
                setLeadBusiness("");
                setLeadError("");
              }}
              className="mt-4 rounded-full border border-slate-300 bg-white px-5 py-2.5 text-sm font-bold text-navy transition hover:border-electric hover:text-electric"
            >
              Submit another lead
            </button>
          </div>
        ) : (
          <form className="mt-3 space-y-3" onSubmit={submitLead}>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="text-sm font-bold text-navy" htmlFor="lead-name">
                  Your name *
                </label>
                <input
                  id="lead-name"
                  value={leadName}
                  onChange={(e) => setLeadName(e.target.value)}
                  placeholder="e.g. Priya Verma"
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-navy outline-none focus:border-teal"
                />
              </div>
              <div>
                <label className="text-sm font-bold text-navy" htmlFor="lead-phone">
                  Your phone *
                </label>
                <input
                  id="lead-phone"
                  type="tel"
                  value={leadPhone}
                  onChange={(e) => setLeadPhone(e.target.value)}
                  placeholder="e.g. 98765 43210"
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-navy outline-none focus:border-teal"
                />
              </div>
              <div>
                <label className="text-sm font-bold text-navy" htmlFor="lead-business">
                  Your business
                </label>
                <input
                  id="lead-business"
                  value={leadBusiness}
                  onChange={(e) => setLeadBusiness(e.target.value)}
                  placeholder="e.g. Bright Minds Academy"
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-navy outline-none focus:border-teal"
                />
              </div>
              <div>
                <label className="text-sm font-bold text-navy" htmlFor="lead-service">
                  Service you are interested in
                </label>
                <select
                  id="lead-service"
                  value={leadService}
                  onChange={(e) => setLeadService(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-navy outline-none focus:border-teal"
                >
                  {SERVICES.map((s) => (
                    <option key={s.slug} value={s.title}>
                      {s.title}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <button
              type="submit"
              disabled={leadBusy}
              className="rounded-full bg-electric px-7 py-3 text-sm font-bold text-white shadow-md transition hover:bg-electric-dark disabled:opacity-60"
            >
              {leadBusy ? "Saving…" : "Save my details as a lead"}
            </button>
          </form>
        )}
        {leadError && (
          <p className="mt-2 text-sm font-bold text-red-600" role="alert">
            {leadError}
          </p>
        )}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* C. AI Appointment Booking                                           */
/* ------------------------------------------------------------------ */

const BOOKING_SERVICES = ["Free demo call", "Free trial class", "Business consultation"] as const;
const BOOKING_SLOTS = ["9:00 AM", "11:00 AM", "2:00 PM", "4:00 PM", "6:00 PM"] as const;

type BookedAppointment = {
  ref: string;
  service: string;
  date: string;
  slot: string;
  name: string;
  mode: "live" | "demo";
  stored: boolean;
};

function AppointmentDemo() {
  const [service, setService] = useState<(typeof BOOKING_SERVICES)[number]>("Free demo call");
  // Dates as ISO (for the API) + display label, generated after mount so
  // server and client render the same first paint.
  const [dates, setDates] = useState<Array<{ iso: string; label: string }>>([]);
  const [dateIso, setDateIso] = useState("");
  const [bookedSlots, setBookedSlots] = useState<string[]>([]);
  const [slot, setSlot] = useState<string>("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [confirmed, setConfirmed] = useState<null | BookedAppointment>(null);
  const [cancelled, setCancelled] = useState(false);

  useEffect(() => {
    const list: Array<{ iso: string; label: string }> = [];
    const now = new Date();
    for (let i = 1; i <= 7; i++) {
      const d = new Date(now);
      d.setDate(now.getDate() + i);
      const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
      list.push({
        iso,
        label: d.toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" }),
      });
    }
    setDates(list);
    setDateIso(list[0]?.iso ?? "");
  }, []);

  // Real availability for the picked date — only booked times come back,
  // no personal data. If the lookup fails, all slots are shown free and
  // the server is the source of truth when confirming.
  useEffect(() => {
    if (!dateIso) return;
    let cancelledFetch = false;
    fetch(`/api/appointments?date=${encodeURIComponent(dateIso)}`)
      .then((r) => r.json())
      .then((data) => {
        if (!cancelledFetch && data?.ok && Array.isArray(data.booked)) setBookedSlots(data.booked);
      })
      .catch(() => {
        if (!cancelledFetch) setBookedSlots([]);
      });
    return () => {
      cancelledFetch = true;
    };
  }, [dateIso]);

  const reset = () => {
    setService("Free demo call");
    setDateIso(dates[0]?.iso ?? "");
    setSlot("");
    setName("");
    setEmail("");
    setPhone("");
    setError("");
    setConfirmed(null);
    setCancelled(false);
  };

  const confirm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError("Please enter your name.");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError("Please enter a valid email address.");
      return;
    }
    if (!slot) {
      setError("Please pick a time slot.");
      return;
    }
    setError("");
    setCancelled(false);
    setBusy(true);
    try {
      const res = await fetch("/api/appointments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          phone: phone.trim(),
          service,
          slot_date: dateIso,
          slot_time: slot,
          businessId: "gserv-ai",
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        mode?: "live" | "demo";
        stored?: boolean;
        appointment?: {
          reference: string;
          service: string;
          slot_date: string;
          slot_time: string;
          name: string;
        };
        error?: string;
      };
      if (!data.ok || !data.appointment) {
        setError(data.error ?? "We could not save your booking. Please try again.");
        return;
      }
      const label = dates.find((d) => d.iso === dateIso)?.label ?? dateIso;
      setConfirmed({
        ref: data.appointment.reference,
        service: data.appointment.service,
        date: label,
        slot: data.appointment.slot_time,
        name: data.appointment.name,
        mode: data.mode ?? "demo",
        stored: data.stored ?? false,
      });
      setBookedSlots((b) => (b.includes(slot) ? b : [...b, slot]));
    } catch {
      setError("We could not save your booking. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  const cancel = async () => {
    if (!confirmed) return;
    if (confirmed.stored) {
      setBusy(true);
      try {
        const res = await fetch("/api/appointments", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ reference: confirmed.ref, action: "cancel" }),
        });
        const data = (await res.json()) as { ok?: boolean; error?: string };
        if (!data.ok) {
          setError(data.error ?? "Could not cancel the booking.");
          setBusy(false);
          return;
        }
      } catch {
        setError("Could not cancel the booking. Please try again.");
        setBusy(false);
        return;
      }
      setBusy(false);
    }
    setBookedSlots((b) => b.filter((s) => s !== confirmed.slot));
    setConfirmed(null);
    setCancelled(true);
    setSlot("");
  };

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="inline-block rounded-full bg-teal/10 px-3 py-1 text-xs font-bold text-teal-700">
          ● Real booking — saved in the database
        </p>
        <ResetButton onReset={reset} label="Reset booking" />
      </div>
      <p className="mt-3 text-sm leading-relaxed text-muted">
        Pick a service, a date and a free time slot, then confirm. Your booking is saved for real and you get a
        booking reference — you can cancel it with that reference. No email is sent.
      </p>

      {confirmed ? (
        <div className="mt-4 rounded-3xl border border-teal bg-teal/5 p-6 shadow-sm">
          <p
            className={`mb-3 inline-block rounded-full px-3 py-1 text-xs font-bold ${
              confirmed.stored ? "bg-teal/10 text-teal-700" : "bg-amber-100 text-amber-800"
            }`}
          >
            {confirmed.stored ? "LIVE BOOKING — saved in the database" : "DEMO BOOKING — not stored"}
          </p>
          <p className="font-heading text-xl font-extrabold text-navy">✓ Booking confirmed</p>
          <dl className="mt-4 space-y-2 text-sm">
            <div className="flex justify-between gap-4">
              <dt className="font-bold text-navy">Booking reference</dt>
              <dd className="text-muted">{confirmed.ref}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="font-bold text-navy">Service</dt>
              <dd className="text-muted">{confirmed.service}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="font-bold text-navy">When</dt>
              <dd className="text-muted">
                {confirmed.date} at {confirmed.slot}
              </dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="font-bold text-navy">Booked for</dt>
              <dd className="text-muted">{confirmed.name}</dd>
            </div>
          </dl>
          {!confirmed.stored && (
            <p className="mt-4 text-xs leading-relaxed text-muted">
              The database is not connected right now, so this booking was not stored. Please try again later or use
              the enquiry form.
            </p>
          )}
          <p className="mt-4 text-xs leading-relaxed text-muted">
            Keep your booking reference — you can cancel this booking with it. In a real setup, a confirmation would
            be sent on WhatsApp and email, with a reminder before the appointment.
          </p>
          {error && (
            <p className="mt-3 text-sm font-bold text-red-600" role="alert">
              {error}
            </p>
          )}
          <div className="mt-5 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={cancel}
              disabled={busy}
              className="rounded-full border border-red-300 bg-white px-5 py-2.5 text-sm font-bold text-red-600 transition hover:bg-red-50 disabled:opacity-60"
            >
              {busy ? "Cancelling…" : "Cancel booking"}
            </button>
            <button
              type="button"
              onClick={reset}
              className="rounded-full bg-navy px-5 py-2.5 text-sm font-bold text-white transition hover:bg-navy-dark"
            >
              Book another
            </button>
          </div>
        </div>
      ) : (
        <form className="mt-4 space-y-4" onSubmit={confirm} noValidate>
          {cancelled && (
            <p className="rounded-2xl bg-amber-50 px-4 py-3 text-sm font-bold text-amber-800" role="status">
              Booking cancelled. You can book a new slot below.
            </p>
          )}
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="text-sm font-bold text-navy" htmlFor="booking-service">
                Service
              </label>
              <select
                id="booking-service"
                value={service}
                onChange={(e) => setService(e.target.value as typeof service)}
                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-navy outline-none focus:border-teal"
              >
                {BOOKING_SERVICES.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-sm font-bold text-navy" htmlFor="booking-date">
                Date
              </label>
              <select
                id="booking-date"
                value={dateIso}
                onChange={(e) => {
                  setDateIso(e.target.value);
                  setSlot("");
                }}
                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-navy outline-none focus:border-teal"
              >
                {dates.map((d) => (
                  <option key={d.iso} value={d.iso}>
                    {d.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <fieldset>
            <legend className="text-sm font-bold text-navy">Available time slots</legend>
            <div className="mt-2 flex flex-wrap gap-2">
              {BOOKING_SLOTS.map((s) => {
                const booked = bookedSlots.includes(s);
                return (
                  <button
                    key={s}
                    type="button"
                    disabled={booked}
                    aria-pressed={slot === s}
                    onClick={() => setSlot(s)}
                    className={`rounded-full px-4 py-2 text-sm font-bold transition ${
                      booked
                        ? "cursor-not-allowed bg-slate-100 text-slate-400 line-through"
                        : slot === s
                          ? "bg-electric text-white shadow-md"
                          : "border border-slate-300 bg-white text-navy hover:border-electric hover:text-electric"
                    }`}
                  >
                    {s}
                  </button>
                );
              })}
            </div>
            <p className="mt-2 text-xs text-muted">Slots already booked by someone else are crossed out.</p>
          </fieldset>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="text-sm font-bold text-navy" htmlFor="booking-name">
                Your name *
              </label>
              <input
                id="booking-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Priya Verma"
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm text-navy outline-none focus:border-teal"
              />
            </div>
            <div>
              <label className="text-sm font-bold text-navy" htmlFor="booking-email">
                Your email *
              </label>
              <input
                id="booking-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="e.g. priya@example.com"
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm text-navy outline-none focus:border-teal"
              />
            </div>
            <div>
              <label className="text-sm font-bold text-navy" htmlFor="booking-phone">
                Your phone (optional)
              </label>
              <input
                id="booking-phone"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="e.g. 98765 43210"
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm text-navy outline-none focus:border-teal"
              />
            </div>
          </div>
          {error && (
            <p className="text-sm font-bold text-red-600" role="alert">
              {error}
            </p>
          )}
          <button
            type="submit"
            disabled={busy}
            className="w-full rounded-full bg-electric px-7 py-3 text-sm font-bold text-white shadow-md transition hover:bg-electric-dark disabled:opacity-60 sm:w-auto"
          >
            {busy ? "Saving…" : "Confirm booking"}
          </button>
        </form>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* D. AI Customer Support                                              */
/* ------------------------------------------------------------------ */

const SUPPORT_FAQ = [
  { q: "What are your fees?", a: "Example answer: our course fee is ₹4,999 for a 3-month batch. A real setup answers with your actual fees." },
  { q: "What are your timings?", a: "Example answer: classes run 8am–12pm and 4pm–8pm, Monday to Saturday. A real setup answers with your real timings." },
  { q: "How do I take admission?", a: "Example answer: fill the enquiry form, visit the centre with your documents, and our team will confirm your batch. A real setup would follow your actual admission steps." },
  { q: "Where are you located?", a: "Example answer: we are located in the city centre, near the main market. A real setup answers with your real address and directions." },
  { q: "Do you offer refunds?", a: "Example answer: fees are refundable within 7 days of joining if no classes were attended. A real setup answers with your actual refund policy." },
  { q: "I have a technical issue", a: "Example answer: please restart the app and check your internet connection. If the problem continues, raise a ticket below and our team will help you." },
];

type TicketStatus = "Open" | "Escalated" | "Resolved";

type StoredTicket = {
  id: string;
  issue: string;
  status: TicketStatus;
  created_at: string;
  mode: "live" | "demo";
  stored: boolean;
};

function SupportDemo() {
  const [open, setOpen] = useState(0);
  const [answer, setAnswer] = useState(
    "Tap a question above and the AI assistant will answer it here. If the AI service is unavailable, you will see a clear error instead of an answer."
  );
  const [answering, setAnswering] = useState(false);
  const [aiMode, setAiMode] = useState<AiMode>("demo");
  const [issue, setIssue] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [ticket, setTicket] = useState<StoredTicket | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const reset = () => {
    setOpen(0);
    setAnswer(
      "Tap a question above and the AI assistant will answer it here. If the AI service is unavailable, you will see a clear error instead of an answer."
    );
    setAnswering(false);
    setIssue("");
    setName("");
    setEmail("");
    setTicket(null);
    setError("");
    setBusy(false);
  };

  // Tap a question: ask the server-side AI (live when configured).
  // No canned fallback — if Gemini is unavailable, show the honest
  // error instead of pretending an AI answer was generated.
  const askQuestion = async (i: number) => {
    setOpen(i);
    setAnswering(true);
    const data = await askAi({ mode: "support", message: SUPPORT_FAQ[i].q, history: [] });
    if (data?.ok && data.reply) {
      setAnswer(data.reply);
      if (data.mode) setAiMode(data.mode);
    } else {
      setAnswer(data?.error || "The AI service is unavailable right now. Please try again in a few minutes.");
    }
    setAnswering(false);
  };

  const createTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!issue.trim()) {
      setError("Please describe your issue first.");
      return;
    }
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError("Please enter a valid email address.");
      return;
    }
    setError("");
    setBusy(true);
    try {
      const res = await fetch("/api/support/tickets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ issue: issue.trim(), name: name.trim(), email: email.trim(), businessId: "gserv-ai" }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        mode?: "live" | "demo";
        stored?: boolean;
        ticket?: { id: string; issue: string; status: string; created_at: string };
        error?: string;
      };
      if (!data.ok || !data.ticket) {
        setError(data.error ?? "We could not create your ticket. Please try again.");
        return;
      }
      setTicket({
        id: data.ticket.id,
        issue: data.ticket.issue,
        status: data.ticket.status as TicketStatus,
        created_at: data.ticket.created_at,
        mode: data.mode ?? "demo",
        stored: data.stored ?? false,
      });
    } catch {
      setError("We could not create your ticket. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  const refreshTicket = async () => {
    if (!ticket || !ticket.stored) return;
    try {
      const res = await fetch(`/api/support/tickets?id=${encodeURIComponent(ticket.id)}`);
      const data = (await res.json()) as { ok?: boolean; ticket?: { status: string } };
      if (data.ok && data.ticket) setTicket({ ...ticket, status: data.ticket.status as TicketStatus });
    } catch {
      // Keep the last known status; the admin dashboard is the source of truth.
    }
  };

  const updateTicketStatus = async (status: TicketStatus) => {
    if (!ticket) return;
    // Demo tickets are not stored: update the status locally and label it.
    if (!ticket.stored) {
      setTicket({ ...ticket, status });
      return;
    }
    try {
      const res = await fetch("/api/support/tickets", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: ticket.id, status }),
      });
      const data = (await res.json()) as { ok?: boolean; ticket?: { status: string }; error?: string };
      if (data.ok && data.ticket) {
        setTicket({ ...ticket, status: data.ticket.status as TicketStatus });
      } else {
        setError(data.error ?? "Could not update the ticket.");
      }
    } catch {
      setError("Could not update the ticket. Please try again.");
    }
  };

  const statusLabel = (status: TicketStatus) =>
    status === "Escalated" ? "Escalated — a team member will call you" : status;

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="flex flex-wrap gap-2">
          <DemoBadge />
          <ModeBadge mode={aiMode} />
        </span>
        <ResetButton onReset={reset} label="Reset support demo" />
      </div>
      <p className="mt-3 text-sm leading-relaxed text-muted">
        Tap a question — the AI support assistant answers instantly from your FAQs. Anything unusual becomes a ticket
        and can be passed to a person.
      </p>
      <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {SUPPORT_FAQ.map((f, i) => (
          <button
            key={f.q}
            type="button"
            onClick={() => askQuestion(i)}
            aria-pressed={open === i}
            className={`rounded-2xl border px-4 py-3 text-left text-sm font-bold transition ${
              open === i
                ? "border-electric bg-electric/5 text-electric shadow-sm"
                : "border-slate-200 bg-white text-navy hover:border-electric hover:shadow-sm"
            }`}
          >
            {f.q}
          </button>
        ))}
      </div>
      <div className="mt-4 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm" aria-live="polite">
        <p className="text-sm font-bold text-navy">{SUPPORT_FAQ[open].q}</p>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          {answering ? <span className="inline-block animate-pulse">Thinking…</span> : answer}
        </p>
      </div>

      <div className="mt-6 rounded-3xl border border-slate-200 bg-mist p-5">
        <h3 className="font-heading text-base font-bold text-navy">Raise a support ticket</h3>
        <p className="mt-1 text-xs leading-relaxed text-muted">
          Tickets are stored in the GServ AI database when it is connected, so the team can follow up. Your name and
          email are optional — add them if you want a reply.
        </p>
        {ticket ? (
          <div className="mt-3 rounded-2xl border border-teal bg-white p-4">
            <p className="mb-3 inline-block rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-800">
              {ticket.stored ? "LIVE TICKET — saved in the database" : "DEMO TICKET — not stored"}
            </p>
            <dl className="space-y-2 text-sm">
              <div className="flex flex-wrap justify-between gap-2">
                <dt className="font-bold text-navy">Ticket ID</dt>
                <dd className="text-muted">{ticket.id}</dd>
              </div>
              <div className="flex flex-wrap justify-between gap-2">
                <dt className="font-bold text-navy">Issue</dt>
                <dd className="text-muted">{ticket.issue}</dd>
              </div>
              <div className="flex flex-wrap justify-between gap-2">
                <dt className="font-bold text-navy">Status</dt>
                <dd className="font-bold text-teal-700">{statusLabel(ticket.status)}</dd>
              </div>
            </dl>
            <div className="mt-4 flex flex-wrap gap-3">
              {ticket.status === "Open" && (
                <button
                  type="button"
                  onClick={() => updateTicketStatus("Escalated")}
                  className="rounded-full bg-amber-500 px-5 py-2.5 text-sm font-bold text-white transition hover:opacity-90"
                >
                  Escalate to a human
                </button>
              )}
              {ticket.status !== "Resolved" && (
                <button
                  type="button"
                  onClick={() => updateTicketStatus("Resolved")}
                  className="rounded-full bg-teal px-5 py-2.5 text-sm font-bold text-white transition hover:opacity-90"
                >
                  Mark as resolved
                </button>
              )}
              {ticket.stored && (
                <button
                  type="button"
                  onClick={refreshTicket}
                  className="rounded-full border border-slate-300 bg-white px-5 py-2.5 text-sm font-bold text-navy transition hover:border-electric hover:text-electric"
                >
                  Refresh status
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setTicket(null);
                  setIssue("");
                  setName("");
                  setEmail("");
                }}
                className="rounded-full border border-slate-300 bg-white px-5 py-2.5 text-sm font-bold text-navy transition hover:border-electric hover:text-electric"
              >
                Raise another ticket
              </button>
            </div>
          </div>
        ) : (
          <form className="mt-3 space-y-3" onSubmit={createTicket}>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="text-sm font-bold text-navy" htmlFor="support-name">
                  Your name (optional)
                </label>
                <input
                  id="support-name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Priya Verma"
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-navy outline-none focus:border-teal"
                />
              </div>
              <div>
                <label className="text-sm font-bold text-navy" htmlFor="support-email">
                  Your email (optional)
                </label>
                <input
                  id="support-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="e.g. priya@example.com"
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-navy outline-none focus:border-teal"
                />
              </div>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row">
              <label htmlFor="support-issue" className="sr-only">
                Describe your issue
              </label>
              <input
                id="support-issue"
                value={issue}
                onChange={(e) => setIssue(e.target.value)}
                placeholder="e.g. I cannot log in to my account"
                className="flex-1 rounded-full border border-slate-300 bg-white px-4 py-2.5 text-sm text-navy outline-none focus:border-teal"
              />
              <button
                type="submit"
                disabled={busy}
                className="rounded-full bg-electric px-6 py-2.5 text-sm font-bold text-white transition hover:bg-electric-dark disabled:opacity-60"
              >
                {busy ? "Creating…" : "Create ticket"}
              </button>
            </div>
          </form>
        )}
        {error && (
          <p className="mt-2 text-sm font-bold text-red-600" role="alert">
            {error}
          </p>
        )}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* E. AI Social Media Automation                                       */
/* ------------------------------------------------------------------ */

const SOCIAL_CATEGORIES = ["Coaching Institute", "Boutique", "Salon", "Clinic"] as const;
const SOCIAL_PLATFORMS = ["Instagram", "Facebook", "LinkedIn"] as const;
const SOCIAL_OCCASIONS = ["New batch starting", "Diwali offer", "Weekend offer", "Festival sale"] as const;

function socialCaption(
  category: (typeof SOCIAL_CATEGORIES)[number],
  platform: (typeof SOCIAL_PLATFORMS)[number],
  occasion: (typeof SOCIAL_OCCASIONS)[number]
): { caption: string; hashtags: string } {
  const base: Record<(typeof SOCIAL_CATEGORIES)[number], { text: string; tags: string }> = {
    "Coaching Institute": {
      text: `${occasion} at our institute! New batches, expert teachers and small classes. Limited seats — DM us "ADMISSION" to book your seat today!`,
      tags: "#CoachingInstitute #NewBatch #AdmissionsOpen #LearnWithUs #ExamPreparation",
    },
    Boutique: {
      text: `${occasion} at our boutique! Fresh designs, handpicked fabrics and styles for every occasion. Visit us or DM to order!`,
      tags: "#Boutique #NewCollection #Fashion #IndianWear #ShopLocal",
    },
    Salon: {
      text: `${occasion} at our salon! Expert stylists, premium products and a relaxing experience. Book your slot today — DM us!`,
      tags: "#Salon #HairCare #BeautySalon #SelfCare #BookNow",
    },
    Clinic: {
      text: `${occasion} at our clinic! Trusted care, experienced doctors and easy appointments. Call or DM to book your visit today!`,
      tags: "#Clinic #HealthCare #Wellness #BookAppointment #HealthyLiving",
    },
  };
  const b = base[category];
  if (platform === "Instagram")
    return { caption: `🎓 ${b.text}`, hashtags: b.tags };
  if (platform === "Facebook")
    return { caption: b.text, hashtags: b.tags };
  return {
    caption: `We are pleased to share: ${occasion.toLowerCase()} at our ${category.toLowerCase()}. Quality, consistency and care — that is what our customers expect from us. Get in touch to know more.`,
    hashtags: b.tags,
  };
}

function SocialDemo() {
  const [category, setCategory] = useState<(typeof SOCIAL_CATEGORIES)[number]>("Coaching Institute");
  const [platform, setPlatform] = useState<(typeof SOCIAL_PLATFORMS)[number]>("Instagram");
  const [occasion, setOccasion] = useState<(typeof SOCIAL_OCCASIONS)[number]>("New batch starting");
  const [generated, setGenerated] = useState(false);
  const [scheduled, setScheduled] = useState(false);
  const timers = useRef<number[]>([]);

  useEffect(() => {
    const held = timers.current;
    return () => held.forEach((t) => window.clearTimeout(t));
  }, []);

  const reset = () => {
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current.length = 0;
    setGenerated(false);
    setScheduled(false);
  };

  const generate = () => {
    setGenerated(false);
    setScheduled(false);
    const t = window.setTimeout(() => setGenerated(true), 700);
    timers.current.push(t);
  };

  const { caption, hashtags } = socialCaption(category, platform, occasion);
  const full = `${caption}\n\n${hashtags}`;

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <DemoBadge />
        <ResetButton onReset={reset} label="Reset social demo" />
      </div>
      <p className="mt-3 text-sm leading-relaxed text-muted">
        Pick a business, a platform and an occasion — the AI writes a ready sample post in that platform&apos;s style.
        Nothing is published anywhere.
      </p>
      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        <div>
          <label className="text-sm font-bold text-navy" htmlFor="social-category">
            Business category
          </label>
          <select
            id="social-category"
            value={category}
            onChange={(e) => {
              setCategory(e.target.value as typeof category);
              setGenerated(false);
              setScheduled(false);
            }}
            className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-navy outline-none focus:border-teal"
          >
            {SOCIAL_CATEGORIES.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="text-sm font-bold text-navy" htmlFor="social-platform">
            Platform
          </label>
          <select
            id="social-platform"
            value={platform}
            onChange={(e) => {
              setPlatform(e.target.value as typeof platform);
              setGenerated(false);
              setScheduled(false);
            }}
            className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-navy outline-none focus:border-teal"
          >
            {SOCIAL_PLATFORMS.map((p) => (
              <option key={p}>{p}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="text-sm font-bold text-navy" htmlFor="social-occasion">
            Occasion / offer
          </label>
          <select
            id="social-occasion"
            value={occasion}
            onChange={(e) => {
              setOccasion(e.target.value as typeof occasion);
              setGenerated(false);
              setScheduled(false);
            }}
            className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-navy outline-none focus:border-teal"
          >
            {SOCIAL_OCCASIONS.map((o) => (
              <option key={o}>{o}</option>
            ))}
          </select>
        </div>
      </div>
      <button
        type="button"
        onClick={generate}
        className="mt-4 rounded-full bg-electric px-7 py-3 text-sm font-bold text-white shadow-md transition hover:bg-electric-dark"
      >
        Generate sample post
      </button>

      {generated && (
        <div className="mt-5 grid gap-5 lg:grid-cols-2">
          <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-sm font-bold text-navy">Generated caption</p>
            <p className="mt-2 text-sm leading-relaxed whitespace-pre-line text-navy">{caption}</p>
            <p className="mt-3 text-sm font-bold text-electric">{hashtags}</p>
            <div className="mt-4 flex flex-wrap gap-3">
              <CopyButton text={full} />
              <button
                type="button"
                onClick={() => setScheduled(true)}
                disabled={scheduled}
                className="rounded-full bg-teal px-5 py-2 text-xs font-bold text-white transition hover:opacity-90 disabled:opacity-60"
              >
                {scheduled ? "✓ Scheduled" : "Schedule post (simulated)"}
              </button>
            </div>
            {scheduled && (
              <p className="mt-3 rounded-2xl bg-teal/10 px-4 py-3 text-sm font-bold text-teal-700" role="status">
                ✓ Post scheduled for tomorrow, 10:00 AM (simulated — nothing was published).
              </p>
            )}
          </div>
          <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
            <div className="flex items-center gap-3 border-b border-slate-100 px-5 py-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-electric to-teal text-sm font-bold text-white">
                {category.charAt(0)}
              </span>
              <span>
                <span className="block text-sm font-bold text-navy">Example {category}</span>
                <span className="block text-xs text-muted">{platform} • Mock preview</span>
              </span>
            </div>
            <div className="flex h-36 items-center justify-center bg-gradient-to-br from-electric/15 via-mist to-teal/15 px-5">
              <p className="text-center font-heading text-lg font-extrabold text-navy">{occasion}</p>
            </div>
            <div className="p-5">
              <p className="text-sm leading-relaxed text-navy">
                <span className="font-bold">example_business</span> {caption}
              </p>
              <p className="mt-2 text-sm font-bold text-electric">{hashtags}</p>
              <p className="mt-3 text-xs text-muted">Mock publishing preview — this post was not published.</p>
            </div>
          </div>
        </div>
      )}
      <AdminNote>
        Want to save drafts like this for real? Drafts are created and scheduled in the admin dashboard — nothing is
        ever posted automatically.
      </AdminNote>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* F. AI Email Automation                                              */
/* ------------------------------------------------------------------ */

const EMAIL_SCENARIOS = [
  "New enquiry reply",
  "Appointment confirmation",
  "Follow-up after no reply",
  "Price quote",
] as const;

function emailDraft(scenario: (typeof EMAIL_SCENARIOS)[number]): { subject: string; body: string } {
  switch (scenario) {
    case "New enquiry reply":
      return {
        subject: "Thanks for your enquiry — here are the details you asked for",
        body: `Hi there,

Thank you for your enquiry with Example Coaching Institute.

Our course fee is ₹4,999 for a 3-month batch, and classes run 8am–12pm and 4pm–8pm, Monday to Saturday. New batches start every Monday.

If you would like to visit the centre or book a free trial class, just reply to this email and we will arrange it.

Warm regards,
Team Example Coaching Institute`,
      };
    case "Appointment confirmation":
      return {
        subject: "Your appointment is confirmed — see you tomorrow",
        body: `Hi there,

Your free trial class is confirmed for tomorrow, 10:00 AM, at Example Coaching Institute, city centre near the main market.

Please arrive 10 minutes early and bring a notebook. If you need to reschedule, reply to this email or call us on 98765 43210.

We look forward to seeing you!

Warm regards,
Team Example Coaching Institute`,
      };
    case "Follow-up after no reply":
      return {
        subject: "Still thinking about joining? Here is a quick reminder",
        body: `Hi there,

We noticed you enquired about our courses a few days ago and wanted to check in.

Seats in the Monday batch are filling fast, and this week we are offering a 10% discount on the first batch. If you have any questions about fees, timings or batches, just reply — we are happy to help.

Warm regards,
Team Example Coaching Institute`,
      };
    case "Price quote":
      return {
        subject: "Your price quote — 3-month batch at Example Coaching Institute",
        body: `Hi there,

Thank you for asking about our prices. Here is your quote:

• 3-month batch: ₹4,999
• Payable in 2 instalments
• Includes study material and weekly tests
• 10% discount on the first batch this week

If you would like to join, reply to this email and we will confirm your batch the same day.

Warm regards,
Team Example Coaching Institute`,
      };
  }
}

function EmailDemo() {
  const [scenario, setScenario] = useState<(typeof EMAIL_SCENARIOS)[number]>("New enquiry reply");
  const [draft, setDraft] = useState<null | { subject: string; body: string }>(null);
  const [sent, setSent] = useState(false);
  const [generating, setGenerating] = useState(false);
  const timers = useRef<number[]>([]);

  useEffect(() => {
    const held = timers.current;
    return () => held.forEach((t) => window.clearTimeout(t));
  }, []);

  const reset = () => {
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current.length = 0;
    setDraft(null);
    setSent(false);
    setGenerating(false);
  };

  const generate = () => {
    setDraft(null);
    setSent(false);
    setGenerating(true);
    const t = window.setTimeout(() => {
      setDraft(emailDraft(scenario));
      setGenerating(false);
    }, 700);
    timers.current.push(t);
  };

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <DemoBadge />
        <ResetButton onReset={reset} label="Reset email demo" />
      </div>
      <p className="mt-3 text-sm leading-relaxed text-muted">
        Choose a sample email scenario — the AI drafts a professional reply for you to review, approve and send. No
        real email is ever sent from this demo.
      </p>
      <div className="mt-4 flex flex-col gap-3 sm:flex-row">
        <div className="flex-1">
          <label className="text-sm font-bold text-navy" htmlFor="email-scenario">
            Email scenario
          </label>
          <select
            id="email-scenario"
            value={scenario}
            onChange={(e) => {
              setScenario(e.target.value as typeof scenario);
              setDraft(null);
              setSent(false);
            }}
            className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-navy outline-none focus:border-teal"
          >
            {EMAIL_SCENARIOS.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </div>
        <button
          type="button"
          onClick={generate}
          disabled={generating}
          className="rounded-full bg-electric px-7 py-3 text-sm font-bold text-white shadow-md transition hover:bg-electric-dark disabled:opacity-60 sm:mt-6"
        >
          {generating ? "Drafting…" : "Generate email"}
        </button>
      </div>

      {draft && (
        <div className="mt-5 overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-100 bg-mist px-5 py-3">
            <p className="text-xs font-bold tracking-wide text-muted uppercase">Subject</p>
            <p className="mt-0.5 text-sm font-bold text-navy">{draft.subject}</p>
          </div>
          <div className="p-5">
            <p className="text-sm leading-relaxed whitespace-pre-line text-navy">{draft.body}</p>
          </div>
          <div className="flex flex-wrap gap-3 border-t border-slate-100 px-5 py-4">
            <CopyButton text={`Subject: ${draft.subject}\n\n${draft.body}`} />
            <button
              type="button"
              onClick={() => setSent(true)}
              disabled={sent}
              className="rounded-full bg-teal px-5 py-2 text-xs font-bold text-white transition hover:opacity-90 disabled:opacity-60"
            >
              {sent ? "✓ Sent (simulated)" : "Approve & send (simulated)"}
            </button>
          </div>
          {sent && (
            <p className="border-t border-slate-100 bg-teal/5 px-5 py-4 text-sm font-bold text-teal-700" role="status">
              ✓ Email approved and sent (simulated). No real email was sent — this is a demonstration of the workflow.
            </p>
          )}
        </div>
      )}
      <AdminNote>
        Real email drafts are written by AI, reviewed and approved in the admin dashboard — nothing is sent until you
        approve it.
      </AdminNote>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* G. AI Business Workflow Automation                                  */
/* ------------------------------------------------------------------ */

const WORKFLOW_TRIGGERS = ["New enquiry received", "New lead added", "Appointment booked", "Website form submitted"] as const;
const WORKFLOW_ACTIONS = [
  "Send WhatsApp reply",
  "Send email reply",
  "Create lead in pipeline",
  "Schedule follow-up reminder",
] as const;

function WorkflowDemo() {
  const [trigger, setTrigger] = useState<(typeof WORKFLOW_TRIGGERS)[number]>("New enquiry received");
  const [action, setAction] = useState<(typeof WORKFLOW_ACTIONS)[number]>("Send WhatsApp reply");
  const [step, setStep] = useState(0);
  const [running, setRunning] = useState(false);
  const timers = useRef<number[]>([]);

  useEffect(() => {
    const held = timers.current;
    return () => held.forEach((t) => window.clearTimeout(t));
  }, []);

  const reset = () => {
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current.length = 0;
    setStep(0);
    setRunning(false);
  };

  const steps = [
    { title: "Trigger fired", text: `"${trigger}" — the workflow starts automatically.` },
    { title: "Details collected", text: "The customer's name, contact and question are gathered into one record." },
    { title: `Action: ${action}`, text: "The chosen action runs using your business details — no manual work." },
    { title: "Logged & done", text: "The workflow is logged, so your team can see exactly what happened." },
  ];

  const run = () => {
    if (running) return;
    reset();
    setRunning(true);
    steps.forEach((_, i) => {
      const t = window.setTimeout(
        () => {
          setStep(i + 1);
          if (i === steps.length - 1) setRunning(false);
        },
        900 * (i + 1)
      );
      timers.current.push(t);
    });
  };

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <DemoBadge />
        <ResetButton onReset={reset} label="Reset workflow" />
      </div>
      <p className="mt-3 text-sm leading-relaxed text-muted">
        Connect a trigger to an action — when the trigger happens, the action runs by itself. This is what happens
        every time a new enquiry arrives.
      </p>
      <div className="mt-4 grid items-stretch gap-3 md:grid-cols-[1fr_auto_1fr]">
        <div className="rounded-3xl border border-electric/40 bg-electric/5 p-5 shadow-sm">
          <p className="text-xs font-bold tracking-wide text-electric uppercase">When this happens</p>
          <label className="mt-2 block text-sm font-bold text-navy" htmlFor="workflow-trigger">
            Trigger
          </label>
          <select
            id="workflow-trigger"
            value={trigger}
            onChange={(e) => {
              setTrigger(e.target.value as typeof trigger);
              reset();
            }}
            className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-navy outline-none focus:border-teal"
          >
            {WORKFLOW_TRIGGERS.map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
          <p className="mt-2 text-sm text-muted">{trigger}</p>
        </div>
        <div className="flex items-center justify-center" aria-hidden="true">
          <span className="flex h-11 w-11 items-center justify-center rounded-full bg-gradient-to-r from-electric to-teal text-lg font-bold text-white shadow-md">
            →
          </span>
        </div>
        <div className="rounded-3xl border border-teal/40 bg-teal/5 p-5 shadow-sm">
          <p className="text-xs font-bold tracking-wide text-teal-700 uppercase">Do this automatically</p>
          <label className="mt-2 block text-sm font-bold text-navy" htmlFor="workflow-action">
            Action
          </label>
          <select
            id="workflow-action"
            value={action}
            onChange={(e) => {
              setAction(e.target.value as typeof action);
              reset();
            }}
            className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-navy outline-none focus:border-teal"
          >
            {WORKFLOW_ACTIONS.map((a) => (
              <option key={a}>{a}</option>
            ))}
          </select>
          <p className="mt-2 text-sm text-muted">{action}</p>
        </div>
      </div>
      <button
        type="button"
        onClick={run}
        disabled={running}
        className="mt-4 rounded-full bg-electric px-7 py-3 text-sm font-bold text-white shadow-md transition hover:bg-electric-dark disabled:opacity-60"
      >
        {running ? "Running workflow…" : step === steps.length ? "Run workflow again" : "Run workflow"}
      </button>
      <ol className="mt-6 space-y-3">
        {steps.map((s, i) => {
          const done = step > i;
          const active = running && step === i;
          return (
            <li
              key={s.title}
              className={`flex items-start gap-3 rounded-2xl border p-4 transition ${
                done ? "border-teal bg-teal/5" : "border-slate-200 bg-white"
              }`}
            >
              <span
                className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-sm font-bold ${
                  done ? "bg-teal text-white" : "bg-slate-200 text-slate-500"
                }`}
              >
                {done ? "✓" : i + 1}
              </span>
              <span>
                <span className="block text-sm font-bold text-navy">
                  {s.title} {active && <span className="text-teal">— working…</span>}
                </span>
                <span className="block text-sm leading-relaxed text-muted">{s.text}</span>
              </span>
            </li>
          );
        })}
      </ol>
      {step === steps.length && (
        <p className="mt-4 rounded-2xl bg-teal/10 px-4 py-3 text-sm font-bold text-teal-700" role="status">
          ✓ Workflow complete (simulated) — {trigger.toLowerCase()} → {action.toLowerCase()}. No real message was sent.
        </p>
      )}
      <AdminNote>
        Real workflows run automatically when a lead, booking or enquiry arrives — create and manage them in the admin
        dashboard.
      </AdminNote>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Module registry + main component                                    */
/* ------------------------------------------------------------------ */

type DemoModule = {
  key: string;
  title: string;
  short: string;
  render: () => React.ReactNode;
};

const MODULES: DemoModule[] = [
  {
    key: "whatsapp-ai-assistant",
    title: "AI WhatsApp Assistant",
    short: SERVICES[0].short,
    render: () => <WhatsAppDemo />,
  },
  {
    key: "ai-lead-generation",
    title: "AI Lead Generation",
    short: SERVICES[1].short,
    render: () => <LeadGenDemo />,
  },
  {
    key: "ai-appointment-booking",
    title: "AI Appointment Booking",
    short: "Let customers book a slot themselves — the assistant confirms it instantly and reminds them before it starts.",
    render: () => <AppointmentDemo />,
  },
  {
    key: "ai-customer-support",
    title: "AI Customer Support",
    short: SERVICES[2].short,
    render: () => <SupportDemo />,
  },
  {
    key: "ai-social-media-automation",
    title: "AI Social Media Automation",
    short: SERVICES[3].short,
    render: () => <SocialDemo />,
  },
  {
    key: "ai-email-automation",
    title: "AI Email Automation",
    short: "Professional email replies drafted, approved and sent automatically — so no enquiry waits for a reply.",
    render: () => <EmailDemo />,
  },
  {
    key: "ai-business-workflow-automation",
    title: "AI Business Workflow Automation",
    short: SERVICES[4].short,
    render: () => <WorkflowDemo />,
  },
];

export default function LiveDemo() {
  const [active, setActive] = useState(MODULES[0].key);
  const [status, setStatus] = useState<null | {
    ai: { configured: boolean; provider: string; mode: "live" | "demo" };
    db: { configured: boolean };
  }>(null);

  // Honest status, fetched from the server — never guessed in the UI.
  useEffect(() => {
    let cancelled = false;
    fetch("/api/ai/status")
      .then((r) => r.json())
      .then((data) => {
        if (!cancelled && data?.ai && data?.db) setStatus(data);
      })
      .catch(() => {
        // Status unknown — the row simply stays hidden; demos still work.
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const current = MODULES.find((m) => m.key === active) ?? MODULES[0];

  return (
    <div>
      {status && (
        <div
          className="mb-6 flex flex-wrap items-center gap-x-6 gap-y-2 rounded-2xl border border-slate-200 bg-white px-5 py-3 text-sm shadow-sm"
          role="status"
        >
          <span>
            <span className="font-bold text-navy">AI: </span>
            {status.ai.configured ? (
              <span className="font-bold text-teal-700">● LIVE AI ({status.ai.provider})</span>
            ) : (
              <span className="font-bold text-amber-700">NOT CONFIGURED — demo mode</span>
            )}
          </span>
          <span>
            <span className="font-bold text-navy">Database: </span>
            {status.db.configured ? (
              <span className="font-bold text-teal-700">● CONNECTED</span>
            ) : (
              <span className="font-bold text-amber-700">NOT CONFIGURED</span>
            )}
          </span>
          <span className="text-xs text-muted">
            Live AI turns on when an AI key is added in Vercel — nothing here is connected until then.
          </span>
        </div>
      )}
      <div
        className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-7"
        role="tablist"
        aria-label="Demo modules"
      >
        {MODULES.map((m, i) => (
          <button
            key={m.key}
            type="button"
            role="tab"
            aria-selected={active === m.key}
            onClick={() => setActive(m.key)}
            className={`rounded-2xl border p-4 text-left shadow-sm transition hover:-translate-y-0.5 hover:shadow-md ${
              active === m.key
                ? "border-electric bg-gradient-to-br from-electric/10 to-teal/10 ring-2 ring-electric"
                : "border-slate-200 bg-white"
            }`}
          >
            <span
              className={`flex h-8 w-8 items-center justify-center rounded-full text-sm font-extrabold ${
                active === m.key ? "bg-electric text-white" : "bg-mist text-navy"
              }`}
            >
              {i + 1}
            </span>
            <span className="mt-2 block text-sm font-bold leading-snug text-navy">{m.title}</span>
          </button>
        ))}
      </div>

      <div className="mt-6 rounded-3xl border border-slate-200 bg-gradient-to-br from-electric/5 via-white to-teal/5 p-5 shadow-lg sm:p-7">
        <h2 className="font-heading text-2xl font-extrabold text-navy">{current.title}</h2>
        <p className="mt-1 text-sm leading-relaxed text-muted">{current.short}</p>
        <div className="mt-5" role="tabpanel" aria-label={current.title}>
          {current.render()}
        </div>
        <p className="mt-6 border-t border-slate-200 pt-4 text-xs leading-relaxed text-muted">
          Chat messages go to our server to get a reply; support tickets, leads and appointments you submit are saved
          live in our database so the team can follow up. Email drafts, social drafts and workflows are now real in
          the admin dashboard — the three tabs on this page show a clearly-labelled simulation for visitors, and
          nothing there is saved or sent.
        </p>
      </div>

      <div className="mt-6 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <h3 className="font-heading text-base font-bold text-navy">Also from GServ AI</h3>
        <div className="mt-3 grid gap-4 sm:grid-cols-2">
          {[SERVICES[5], SERVICES[6]].map((s) => (
            <div key={s.slug} className="rounded-2xl bg-mist p-4">
              <p className="text-sm font-bold text-navy">{s.title}</p>
              <p className="mt-1 text-sm leading-relaxed text-muted">{s.short}</p>
            </div>
          ))}
        </div>
        <p className="mt-4 text-sm">
          <Link href="/services" className="font-bold text-electric hover:text-electric-dark">
            Explore all our services →
          </Link>
        </p>
      </div>

      <div className="mt-6 overflow-hidden rounded-3xl bg-navy p-8 text-center shadow-xl">
        <h2 className="font-heading text-2xl font-extrabold text-white sm:text-3xl">Liked what you tried?</h2>
        <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-slate-300 sm:text-base">
          Book a free demo and we will show you how automation would work for your business — using your real
          enquiries, not a generic script.
        </p>
        <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
          <Link
            href="/demo"
            className="rounded-full bg-electric px-7 py-3.5 text-sm font-bold text-white shadow-md transition hover:bg-electric-dark"
          >
            Book a free demo
          </Link>
          <Link
            href="/contact"
            className="rounded-full border border-white/40 px-7 py-3.5 text-sm font-bold text-white transition hover:bg-white/10"
          >
            Contact us
          </Link>
        </div>
      </div>
    </div>
  );
}
