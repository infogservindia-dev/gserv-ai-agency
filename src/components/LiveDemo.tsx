"use client";

import { useState } from "react";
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
/* 1. WhatsApp AI Automation                                           */
/* ------------------------------------------------------------------ */

type ChatMsg = { from: "visitor" | "ai"; text: string };

const WHATSAPP_SUGGESTIONS = [
  "What are your fees?",
  "What are your timings?",
  "Which batches are available?",
  "How do I take admission?",
  "Where are you located?",
  "Do you have a discount?",
];

function whatsappReply(q: string): string {
  const s = q.toLowerCase();
  // Specific topics first, so "what are the fees for NEET batches?" answers about fees.
  if (s.includes("discount") || s.includes("offer") || s.includes("scholarship") || s.includes("concession"))
    return "Yes — this example institute gives a 10% discount on the first batch, and a 20% discount for two students joining together. Want me to check the discount for your course?";
  if (s.includes("fee") || s.includes("price") || s.includes("cost") || s.includes("charges") || s.includes("payment") || s.includes("installment") || s.includes("emi"))
    return "Our example fee is ₹4,999 for a 3-month batch, payable in 2 instalments. Want me to book a seat for you?";
  if (s.includes("admission") || s.includes("admit") || s.includes("join") || s.includes("enrol") || s.includes("enroll") || s.includes("register"))
    return "To take admission, just fill the enquiry form or visit the centre with your ID proof — our team will confirm your batch the same day. Shall I start your admission?";
  if (s.includes("batch") || s.includes("class") || s.includes("course") || s.includes("subject"))
    return "We have morning (8am–12pm) and evening (4pm–8pm) batches starting every Monday, for Class 10, Class 12, NEET and JEE. Which batch would you like?";
  if (s.includes("neet") || s.includes("jee") || s.includes("exam") || s.includes("test") || s.includes("board"))
    return "Yes, we have special batches for NEET, JEE and board exams, with weekly tests and previous-year papers. Which exam are you preparing for?";
  if (s.includes("teacher") || s.includes("faculty") || s.includes("sir") || s.includes("madam") || s.includes("tutor"))
    return "Our example teachers have 10+ years of experience and take small batches of 25 students, so every student gets attention. Want to meet a teacher in a free trial class?";
  if (s.includes("demo") || s.includes("trial") || s.includes("free class") || s.includes("sample"))
    return "Yes — you can attend one free trial class before joining. Shall I book your free trial class for tomorrow?";
  if (s.includes("seat") || s.includes("available") || s.includes("vacancy") || s.includes("full"))
    return "Yes, seats are available in both morning and evening batches, but they fill fast — only a few seats are left in the Monday batch. Want me to hold a seat for you?";
  if (s.includes("location") || s.includes("address") || s.includes("where") || s.includes("reach") || s.includes("direction") || s.includes("near"))
    return "We are located in the city centre, near the main market — easy to reach by bus and auto. Shall I send you the location on WhatsApp?";
  if (s.includes("contact") || s.includes("call") || s.includes("phone") || s.includes("number") || s.includes("whatsapp"))
    return "You can call or WhatsApp us on our example number 98765 43210, between 8am and 8pm. Shall I ask the team to call you back?";
  if (s.includes("timing") || s.includes("time") || s.includes("when") || s.includes("hours") || s.includes("open") || s.includes("close"))
    return "Our example timings are 8am–12pm and 4pm–8pm, Monday to Saturday. The morning batch starts at 8am — would you like the morning or evening batch?";
  if (s.includes("thank"))
    return "You are most welcome! If you have any more questions about fees, timings or admission, just ask me here.";
  if (s.includes("hello") || s.includes("hi") || s.includes("hey") || s.includes("namaste") || s.includes("good morning") || s.includes("good afternoon") || s.includes("good evening"))
    return "Hello! Welcome to our example institute. I can help you with fees, timings, batches, admission or location — what would you like to know?";
  return "I can help you with fees, timings, batches, admission, location and discounts — just ask me about any of those. For anything else, I can connect you to our team. What would you like to know?";
}

function WhatsAppDemo() {
  const [messages, setMessages] = useState<ChatMsg[]>([
    { from: "ai", text: "Hello! This is a demo of an AI assistant on WhatsApp. Ask me about fees, timings, batches, admission, location or discounts." },
  ]);
  const [input, setInput] = useState("");
  const [typing, setTyping] = useState(false);

  const send = (text: string) => {
    const q = text.trim();
    if (!q || typing) return;
    setMessages((m) => [...m, { from: "visitor", text: q }]);
    setInput("");
    setTyping(true);
    setTimeout(() => {
      setMessages((m) => [...m, { from: "ai", text: whatsappReply(q) }]);
      setTyping(false);
    }, 700);
  };

  return (
    <div>
      <DemoBadge />
      <p className="mt-3 text-sm leading-relaxed text-muted">
        Type a question below, or tap a suggestion. The AI replies instantly — even outside working hours.
      </p>
      <div className="mt-4 rounded-3xl border border-slate-200 bg-[#e7f6ec] p-4">
        <div className="rounded-t-2xl bg-[#075e54] px-4 py-2.5 text-sm font-bold text-white">
          WhatsApp — Example Business
        </div>
        <div className="flex h-64 flex-col gap-2 overflow-y-auto rounded-b-2xl bg-[#ece5dd] p-3">
          {messages.map((m, i) => (
            <div
              key={i}
              className={`max-w-[85%] rounded-2xl px-3 py-2 text-sm leading-relaxed shadow-sm ${
                m.from === "visitor" ? "self-end rounded-br-sm bg-[#dcf8c6] text-slate-800" : "self-start rounded-bl-sm bg-white text-slate-800"
              }`}
            >
              {m.text}
            </div>
          ))}
          {typing && (
            <div className="self-start rounded-2xl rounded-bl-sm bg-white px-3 py-2 text-sm text-muted shadow-sm">typing…</div>
          )}
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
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
          <input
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
  );
}

/* ------------------------------------------------------------------ */
/* 2. AI Lead Management                                               */
/* ------------------------------------------------------------------ */

type Lead = { name: string; interest: string; priority: "Hot" | "Warm" | "Cold" };

function priorityFor(interest: string): Lead["priority"] {
  if (interest === "Admission enquiry") return "Hot";
  if (interest === "Just browsing") return "Cold";
  return "Warm";
}

const PRIORITY_STYLE: Record<Lead["priority"], string> = {
  Hot: "bg-red-100 text-red-700",
  Warm: "bg-amber-100 text-amber-700",
  Cold: "bg-slate-200 text-slate-600",
};

function LeadDemo() {
  const [name, setName] = useState("");
  const [interest, setInterest] = useState("Admission enquiry");
  const [leads, setLeads] = useState<Lead[]>([
    { name: "Example Student", interest: "Admission enquiry", priority: "Hot" },
  ]);

  return (
    <div>
      <DemoBadge />
      <p className="mt-3 text-sm leading-relaxed text-muted">
        Add a lead and see it organised automatically. Rule used here: Admission enquiry → Hot, Fee or Course enquiry → Warm, Just browsing → Cold.
      </p>
      <div className="mt-4 grid gap-6 md:grid-cols-2">
        <form
          className="rounded-3xl border border-slate-200 bg-white p-5"
          onSubmit={(e) => {
            e.preventDefault();
            if (!name.trim()) return;
            setLeads((l) => [{ name: name.trim(), interest, priority: priorityFor(interest) }, ...l]);
            setName("");
          }}
        >
          <label className="text-sm font-bold text-navy" htmlFor="lead-name">Lead name</label>
          <input
            id="lead-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Rahul Sharma"
            className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm text-navy outline-none focus:border-teal"
          />
          <label className="mt-4 block text-sm font-bold text-navy" htmlFor="lead-interest">Interested in</label>
          <select
            id="lead-interest"
            value={interest}
            onChange={(e) => setInterest(e.target.value)}
            className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-navy outline-none focus:border-teal"
          >
            <option>Admission enquiry</option>
            <option>Fee enquiry</option>
            <option>Course details</option>
            <option>Just browsing</option>
          </select>
          <button type="submit" className="mt-4 w-full rounded-full bg-electric px-5 py-2.5 text-sm font-bold text-white transition hover:bg-electric-dark">
            Add lead
          </button>
        </form>
        <div className="rounded-3xl border border-slate-200 bg-white p-5">
          <h3 className="font-heading text-base font-bold text-navy">Your leads ({leads.length})</h3>
          <ul className="mt-3 space-y-2">
            {leads.map((l, i) => (
              <li key={i} className="flex items-center justify-between gap-2 rounded-xl bg-mist px-3 py-2.5 text-sm">
                <span>
                  <span className="font-bold text-navy">{l.name}</span>
                  <span className="block text-xs text-muted">{l.interest}</span>
                </span>
                <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${PRIORITY_STYLE[l.priority]}`}>{l.priority}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* 3. AI Customer Support                                              */
/* ------------------------------------------------------------------ */

const FAQ = [
  { q: "What are your fees?", a: "Example answer: our course fee is ₹4,999 for a 3-month batch. A real setup answers with your actual fees." },
  { q: "What are your timings?", a: "Example answer: classes run 8am–12pm and 4pm–8pm, Monday to Saturday. A real setup answers with your real timings." },
  { q: "How do I take admission?", a: "Example answer: fill the enquiry form, visit the centre with your documents, and our team will confirm your batch. A real setup would follow your actual admission steps." },
  { q: "Where are you located?", a: "Example answer: we are located in the city centre, near the main market. A real setup answers with your real address and directions." },
];

function SupportDemo() {
  const [open, setOpen] = useState(0);
  return (
    <div>
      <DemoBadge />
      <p className="mt-3 text-sm leading-relaxed text-muted">
        Tap a question — the AI support assistant answers instantly from your FAQs, and passes anything unusual to a person.
      </p>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        {FAQ.map((f, i) => (
          <button
            key={f.q}
            type="button"
            onClick={() => setOpen(i)}
            className={`rounded-2xl border px-4 py-3 text-left text-sm font-bold transition ${
              open === i ? "border-electric bg-electric/5 text-electric" : "border-slate-200 bg-white text-navy hover:border-electric"
            }`}
          >
            {f.q}
          </button>
        ))}
      </div>
      <div className="mt-4 rounded-3xl border border-slate-200 bg-white p-5">
        <p className="text-sm font-bold text-navy">{FAQ[open].q}</p>
        <p className="mt-2 text-sm leading-relaxed text-muted">{FAQ[open].a}</p>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* 4. Social Media Marketing Automation                                */
/* ------------------------------------------------------------------ */

const SOCIAL_BUSINESSES = ["Coaching Institute", "Boutique", "Salon"] as const;
const SOCIAL_OCCASIONS = ["New batch starting", "Diwali offer", "Weekend offer", "Festival sale"] as const;

function SocialDemo() {
  const [business, setBusiness] = useState<(typeof SOCIAL_BUSINESSES)[number]>("Coaching Institute");
  const [occasion, setOccasion] = useState<(typeof SOCIAL_OCCASIONS)[number]>("New batch starting");

  const caption =
    business === "Coaching Institute"
      ? `🎓 ${occasion} at our institute! New batches, expert teachers and small classes. Limited seats — DM us "ADMISSION" to book your seat today!`
      : business === "Boutique"
        ? `✨ ${occasion} at our boutique! Fresh designs, handpicked fabrics and styles for every occasion. Visit us or DM to order!`
        : `💇 ${occasion} at our salon! Expert stylists, premium products and a relaxing experience. Book your slot today — DM us!`;
  const hashtags =
    business === "Coaching Institute"
      ? "#CoachingInstitute #NewBatch #AdmissionsOpen #LearnWithUs #ExamPreparation"
      : business === "Boutique"
        ? "#Boutique #NewCollection #Fashion #IndianWear #ShopLocal"
        : "#Salon #HairCare #BeautySalon #SelfCare #BookNow";

  const full = `${caption}\n\n${hashtags}`;

  return (
    <div>
      <DemoBadge />
      <p className="mt-3 text-sm leading-relaxed text-muted">
        Pick your business and an occasion — a ready sample post is written for you. In a real setup, posts like this are planned and scheduled automatically.
      </p>
      <div className="mt-4 flex flex-wrap gap-3">
        <div>
          <label className="text-sm font-bold text-navy" htmlFor="social-business">Business type</label>
          <select
            id="social-business"
            value={business}
            onChange={(e) => setBusiness(e.target.value as typeof business)}
            className="mt-1 rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-navy outline-none focus:border-teal"
          >
            {SOCIAL_BUSINESSES.map((b) => (
              <option key={b}>{b}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="text-sm font-bold text-navy" htmlFor="social-occasion">Occasion / offer</label>
          <select
            id="social-occasion"
            value={occasion}
            onChange={(e) => setOccasion(e.target.value as typeof occasion)}
            className="mt-1 rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-navy outline-none focus:border-teal"
          >
            {SOCIAL_OCCASIONS.map((o) => (
              <option key={o}>{o}</option>
            ))}
          </select>
        </div>
      </div>
      <div className="mt-4 rounded-3xl border border-slate-200 bg-white p-5">
        <p className="text-sm leading-relaxed whitespace-pre-line text-navy">{caption}</p>
        <p className="mt-3 text-sm font-bold text-electric">{hashtags}</p>
        <div className="mt-4">
          <CopyButton text={full} />
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* 5. Business Workflow Automation                                     */
/* ------------------------------------------------------------------ */

const WORKFLOW_STEPS = [
  { title: "Enquiry received", text: "A new enquiry from your website is captured automatically." },
  { title: "Auto-reply sent", text: "The customer gets an instant reply with timings and next steps." },
  { title: "Reminder scheduled", text: "Your team gets a reminder to follow up tomorrow morning." },
];

function WorkflowDemo() {
  const [step, setStep] = useState(0);
  const [running, setRunning] = useState(false);

  const run = () => {
    if (running) return;
    setRunning(true);
    setStep(0);
    WORKFLOW_STEPS.forEach((_, i) => {
      setTimeout(() => {
        setStep(i + 1);
        if (i === WORKFLOW_STEPS.length - 1) setRunning(false);
      }, 900 * (i + 1));
    });
  };

  return (
    <div>
      <DemoBadge />
      <p className="mt-3 text-sm leading-relaxed text-muted">
        One click runs the whole workflow — no copy-paste, no missed follow-up. This is what happens every time a new enquiry arrives.
      </p>
      <button
        type="button"
        onClick={run}
        disabled={running}
        className="mt-4 rounded-full bg-electric px-7 py-3 text-sm font-bold text-white transition hover:bg-electric-dark disabled:opacity-60"
      >
        {running ? "Running…" : step === WORKFLOW_STEPS.length ? "Run demo workflow again" : "Run demo workflow"}
      </button>
      <ol className="mt-6 space-y-3">
        {WORKFLOW_STEPS.map((s, i) => {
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
      {step === WORKFLOW_STEPS.length && (
        <p className="mt-4 rounded-2xl bg-teal/10 px-4 py-3 text-sm font-bold text-teal-700">
          ✓ Workflow complete — enquiry handled, customer replied, follow-up scheduled.
        </p>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* 6. Website Enquiry Automation                                       */
/* ------------------------------------------------------------------ */

function EnquiryAutomationDemo() {
  const [name, setName] = useState("");
  const [question, setQuestion] = useState("");
  const [sent, setSent] = useState(false);

  return (
    <div>
      <DemoBadge />
      <p className="mt-3 text-sm leading-relaxed text-muted">
        Fill this mini enquiry form — see the instant auto-reply a visitor would receive, even at 11 pm. Nothing is saved or emailed from this demo.
      </p>
      <form
        className="mt-4 rounded-3xl border border-slate-200 bg-white p-5"
        onSubmit={(e) => {
          e.preventDefault();
          if (!name.trim() || !question.trim()) return;
          setSent(true);
        }}
      >
        <label className="text-sm font-bold text-navy" htmlFor="mini-name">Your name</label>
        <input
          id="mini-name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="e.g. Priya Verma"
          className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm text-navy outline-none focus:border-teal"
        />
        <label className="mt-4 block text-sm font-bold text-navy" htmlFor="mini-question">Your question</label>
        <input
          id="mini-question"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder="e.g. What are the batch timings?"
          className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm text-navy outline-none focus:border-teal"
        />
        <button type="submit" className="mt-4 w-full rounded-full bg-electric px-5 py-2.5 text-sm font-bold text-white transition hover:bg-electric-dark">
          Send enquiry
        </button>
      </form>
      {sent && (
        <div className="mt-4 rounded-3xl border border-teal bg-teal/5 p-5">
          <p className="text-sm font-bold text-navy">Instant auto-reply the visitor would receive:</p>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            Hi {name.trim()}, thanks for your enquiry! We received your question — “{question.trim()}” — and our team will reply shortly.
            Our timings are 8am–8pm, Monday to Saturday. This is a simulated reply; a real setup would use your own timings and answers.
          </p>
          <button
            type="button"
            onClick={() => {
              setSent(false);
              setName("");
              setQuestion("");
            }}
            className="mt-3 text-sm font-bold text-electric hover:text-electric-dark"
          >
            Try another enquiry →
          </button>
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* 7. Website Creation for Businesses                                  */
/* ------------------------------------------------------------------ */

const PREVIEW_BUSINESSES = [
  { type: "Coaching Institute", name: "Bright Future Coaching", services: ["Class 10 & 12", "NEET / JEE batches", "Weekend classes"] },
  { type: "Boutique", name: "Style Studio Boutique", services: ["Custom stitching", "Daily wear", "Festive collection"] },
  { type: "Salon", name: "Glow & Style Salon", services: ["Haircut & styling", "Bridal makeup", "Facials"] },
] as const;

const PREVIEW_COLOURS = [
  { name: "Navy", value: "#10243A" },
  { name: "Teal", value: "#14B8A6" },
  { name: "Electric Blue", value: "#2563EB" },
  { name: "Maroon", value: "#7f1d2d" },
] as const;

function WebsiteCreationDemo() {
  const [type, setType] = useState<(typeof PREVIEW_BUSINESSES)[number]["type"]>("Coaching Institute");
  const [colour, setColour] = useState<(typeof PREVIEW_COLOURS)[number]["value"]>("#10243A");
  const [name, setName] = useState("Bright Future Coaching");
  const business = PREVIEW_BUSINESSES.find((b) => b.type === type)!;

  return (
    <div>
      <DemoBadge />
      <p className="mt-3 text-sm leading-relaxed text-muted">
        Pick a business type and a colour — see a mini preview of the kind of website we build for businesses like yours.
      </p>
      <div className="mt-4 flex flex-wrap gap-3">
        <div>
          <label className="text-sm font-bold text-navy" htmlFor="preview-type">Business type</label>
          <select
            id="preview-type"
            value={type}
            onChange={(e) => {
              const t = e.target.value as typeof type;
              setType(t);
              setName(PREVIEW_BUSINESSES.find((b) => b.type === t)!.name);
            }}
            className="mt-1 rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-navy outline-none focus:border-teal"
          >
            {PREVIEW_BUSINESSES.map((b) => (
              <option key={b.type}>{b.type}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="text-sm font-bold text-navy" htmlFor="preview-colour">Colour</label>
          <select
            id="preview-colour"
            value={colour}
            onChange={(e) => setColour(e.target.value as typeof colour)}
            className="mt-1 rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-navy outline-none focus:border-teal"
          >
            {PREVIEW_COLOURS.map((c) => (
              <option key={c.name} value={c.value}>{c.name}</option>
            ))}
          </select>
        </div>
        <div className="min-w-52 flex-1">
          <label className="text-sm font-bold text-navy" htmlFor="preview-name">Business name</label>
          <input
            id="preview-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm text-navy outline-none focus:border-teal"
          />
        </div>
      </div>
      <div className="mt-4 overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
        <div className="px-5 py-6 text-white" style={{ backgroundColor: colour }}>
          <p className="font-heading text-xl font-extrabold">{name || "Your Business Name"}</p>
          <p className="mt-1 text-sm opacity-90">{type} • Fast, mobile-friendly website</p>
        </div>
        <div className="p-5">
          <p className="text-sm font-bold text-navy">Our services</p>
          <ul className="mt-2 space-y-1.5 text-sm text-muted">
            {business.services.map((s) => (
              <li key={s}>✓ {s}</li>
            ))}
          </ul>
          <button
            type="button"
            className="mt-4 rounded-full px-5 py-2.5 text-sm font-bold text-white transition hover:opacity-90"
            style={{ backgroundColor: colour }}
          >
            Contact us
          </button>
          <p className="mt-3 text-xs text-muted">Sample preview only — your real website would have your services, prices, photos and enquiry form.</p>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Tab panels                                                          */
/* ------------------------------------------------------------------ */

function DemoPanel({ slug }: { slug: string }) {
  switch (slug) {
    case "whatsapp-ai-automation":
      return <WhatsAppDemo />;
    case "ai-lead-management":
      return <LeadDemo />;
    case "ai-customer-support":
      return <SupportDemo />;
    case "social-media-marketing-automation":
      return <SocialDemo />;
    case "business-workflow-automation":
      return <WorkflowDemo />;
    case "website-enquiry-automation":
      return <EnquiryAutomationDemo />;
    case "website-creation":
      return <WebsiteCreationDemo />;
    default:
      return null;
  }
}

/* ------------------------------------------------------------------ */
/* Main component                                                      */
/* ------------------------------------------------------------------ */

export default function LiveDemo() {
  const [active, setActive] = useState(SERVICES[0].slug);
  const current = SERVICES.find((s) => s.slug === active) ?? SERVICES[0];

  return (
    <div>
      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Services">
        {SERVICES.map((s) => (
          <button
            key={s.slug}
            type="button"
            role="tab"
            aria-selected={active === s.slug}
            onClick={() => setActive(s.slug)}
            className={`rounded-full px-4 py-2.5 text-sm font-bold transition ${
              active === s.slug
                ? "bg-electric text-white shadow-md"
                : "border border-slate-300 bg-white text-navy hover:border-electric hover:text-electric"
            }`}
          >
            {s.title}
          </button>
        ))}
      </div>

      <div className="mt-6 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
        <h2 className="font-heading text-2xl font-extrabold text-navy">{current.title}</h2>
        <p className="mt-1 text-sm leading-relaxed text-muted">{current.short}</p>
        <div className="mt-5">
          <DemoPanel slug={current.slug} />
        </div>
        <p className="mt-6 border-t border-slate-100 pt-4 text-xs leading-relaxed text-muted">
          This is a simulated example to show how the service works. Your real setup would use your own fees, timings,
          FAQs and processes.
        </p>
      </div>

      <div className="mt-10 rounded-3xl bg-navy p-8 text-center">
        <h2 className="font-heading text-2xl font-extrabold text-white sm:text-3xl">Liked what you tried?</h2>
        <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-slate-300 sm:text-base">
          Book a free demo and we will show you how automation would work for your business — using your real enquiries, not a generic script.
        </p>
        <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
          <Link href="/demo" className="rounded-full bg-electric px-7 py-3.5 text-sm font-bold text-white shadow-md transition hover:bg-electric-dark">
            Book a free demo
          </Link>
          <Link href="/contact" className="rounded-full border border-white/40 px-7 py-3.5 text-sm font-bold text-white transition hover:bg-white/10">
            Contact us
          </Link>
        </div>
      </div>
    </div>
  );
}
