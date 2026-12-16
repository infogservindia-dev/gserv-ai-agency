import type { Metadata } from "next";
import Link from "next/link";
import HeroIllustration from "@/components/HeroIllustration";
import EnquiryForm from "@/components/EnquiryForm";
import Pricing from "@/components/Pricing";
import { SectionHeading } from "@/components/Section";
import { INDUSTRIES, SERVICES } from "@/lib/data";

export const metadata: Metadata = {
  title: "GServ AI — Automate Smarter. Grow Faster.",
  description:
    "AI Automation Solutions for Modern Businesses in India. We help businesses automate customer communication, manage leads, improve customer support and simplify daily operations.",
};

const BENEFITS = [
  { title: "Save time every day", text: "Repetitive replies, follow-ups and reminders run automatically, so your team can focus on customers." },
  { title: "Never miss an enquiry", text: "Every message and website enquiry is captured and organised — even outside working hours." },
  { title: "Reply faster", text: "Customers get helpful answers in seconds, not hours, and are more likely to choose your business." },
  { title: "Work with your current tools", text: "Automation is built around the channels you already use, such as WhatsApp and your website." },
  { title: "Start small, grow steadily", text: "Begin with one service, see it working, then add more automation when you are ready." },
  { title: "Made for Indian businesses", text: "Designed for how Indian customers actually enquire — on WhatsApp, at all hours, in everyday language." },
];

const STEPS = [
  { n: "01", title: "Book a free demo", text: "Tell us about your business and what takes up your team's time." },
  { n: "02", title: "See it working", text: "We show you how automation would handle your real enquiries and daily tasks." },
  { n: "03", title: "We set it up for you", text: "We configure the automation using your own FAQs, timings and processes." },
  { n: "04", title: "You grow, it keeps working", text: "Automation runs in the background while your team focuses on customers." },
];

const WHY = [
  { title: "Practical, not complicated", text: "We focus on automation that saves real time from day one — not technology for its own sake." },
  { title: "Built around your business", text: "Every setup uses your own answers, services and processes, not generic replies." },
  { title: "Coaching institutes first", text: "We understand enquiry-heavy businesses, starting with coaching institutes and education." },
  { title: "Honest about what is ready", text: "We only describe a service or integration as working once it has actually been built and tested." },
];

const COACHING_FACILITIES = [
  { title: "White label — your own brand", text: "Your institute name, logo and domain on your own website, plus an installable app that carries your institute name on the phone." },
  { title: "One-click GPS photo attendance", text: "GPS photo attendance for students, teachers and staff — false attendance cannot be created. Subject-wise attendance is included." },
  { title: "AI Agent that does the work", text: "An AI Agent add-on (₹499/month) that works in chat for the owner — including ready posters and Reels for your institute." },
  { title: "Free AI Tutor in 13 languages", text: "Students get a free AI Tutor in 13 languages, by voice and text, to clear doubts any time." },
  { title: "Online admission & fees to you", text: "Students take admission online, and fees are paid directly to the institute owner — never to GServ." },
  { title: "Hostel management", text: "Add your hostels and seat numbers; hosteller students pick a free seat and it is allotted automatically." },
  { title: "Salary system with leave rules", text: "Teacher and staff salary with your leave rules — extra absent or leave days are deducted automatically." },
  { title: "Franchise under your brand", text: "Give franchise centers under your own brand, with your own franchise plans and prices that you control." },
  { title: "Exams, marksheets & certificates", text: "Online MCQ exams with a question bank, plus marksheets and certificates in your institute's own format with online verification." },
  { title: "Notes, videos & online classes", text: "Course-wise notes and videos for students, and online classes they can join from their login." },
  { title: "Permissions & multiple owners", text: "Owner-controlled permissions for teachers and staff, multiple owners, and emails sent in your institute's name." },
  { title: "Marketing ready in one click", text: "Post text, picture and Reel ready in one click for WhatsApp, Facebook and Instagram — you approve and post." },
];

export default function Home() {
  return (
    <>
      {/* Hero */}
      <section className="bg-gradient-to-b from-mist to-white">
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 py-16 sm:px-6 lg:grid-cols-2 lg:px-8 lg:py-24">
          <div className="animate-fade-up">
            <p className="inline-block rounded-full bg-teal/10 px-4 py-1.5 text-xs font-bold tracking-wide text-teal-700 uppercase">
              AI Automation Agency • India
            </p>
            <h1 className="mt-5 font-heading text-4xl font-extrabold leading-tight tracking-tight text-navy text-balance sm:text-5xl lg:text-6xl">
              Automate Smarter. <span className="text-electric">Grow Faster.</span>
            </h1>
            <p className="mt-4 font-heading text-xl font-semibold text-navy sm:text-2xl">
              AI Automation Solutions for Modern Businesses.
            </p>
            <p className="mt-4 max-w-xl text-base leading-relaxed text-muted sm:text-lg">
              We help businesses automate customer communication, manage leads, improve customer support and simplify daily operations using intelligent AI solutions.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link href="/demo" className="rounded-full bg-electric px-7 py-3.5 text-center text-sm font-bold text-white shadow-md transition hover:bg-electric-dark">
                Get a Free Demo
              </Link>
              <Link href="/services" className="rounded-full border border-slate-300 bg-white px-7 py-3.5 text-center text-sm font-bold text-navy transition hover:bg-mist">
                Explore Our Services
              </Link>
            </div>
            <p className="mt-5 text-sm text-muted">Fully online agency • Serving businesses across India • Starting with coaching institutes</p>
            <p className="mt-3 text-sm">
              <Link href="/live-demo" className="font-bold text-electric hover:text-electric-dark">Try the live demo →</Link>
            </p>
          </div>
          <HeroIllustration />
        </div>
      </section>

      {/* Services highlights */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20" aria-labelledby="services-heading">
        <div id="services-heading"><SectionHeading eyebrow="What we do" title="AI automation for the work that repeats every day" description="Six services that handle enquiries, follow-ups and support — so your team does not have to repeat the same work." /></div>
        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {SERVICES.map((s) => (
            <article key={s.slug} className="flex flex-col rounded-3xl border border-slate-200 bg-white p-7 shadow-sm transition hover:shadow-md">
              <h3 className="font-heading text-lg font-bold text-navy">{s.title}</h3>
              <p className="mt-2 flex-1 text-sm leading-relaxed text-muted">{s.short}</p>
              <Link href={`/services#${s.slug}`} className="mt-5 text-sm font-bold text-electric hover:text-electric-dark">Learn more →</Link>
            </article>
          ))}
        </div>
        <div className="mt-8 text-center">
          <Link href="/services" className="rounded-full bg-navy px-7 py-3.5 text-sm font-bold text-white transition hover:bg-navy-dark">View All Services</Link>
        </div>
      </section>

      {/* Benefits */}
      <section className="bg-mist" aria-labelledby="benefits-heading">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
          <div id="benefits-heading"><SectionHeading eyebrow="Benefits" title="Why businesses automate with GServ AI" /></div>
          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {BENEFITS.map((b) => (
              <article key={b.title} className="rounded-3xl bg-white p-7 shadow-sm">
                <span aria-hidden="true" className="text-xl text-teal">✓</span>
                <h3 className="mt-3 font-heading text-lg font-bold text-navy">{b.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted">{b.text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Industries */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20" aria-labelledby="industries-heading">
        <div id="industries-heading"><SectionHeading eyebrow="Industries" title="Built for enquiry-heavy businesses" description="From coaching institutes to clinics, we help businesses that answer a lot of customer questions every day." /></div>
        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {INDUSTRIES.slice(0, 8).map((ind) => (
            <article key={ind.name} className={`rounded-3xl border p-6 ${ind.featured ? "border-teal bg-teal/5 ring-1 ring-teal" : "border-slate-200 bg-white"}`}>
              {ind.featured && <span className="mb-3 inline-block rounded-full bg-teal px-3 py-1 text-xs font-bold text-white">FIRST FOCUS</span>}
              <h3 className="font-heading text-base font-bold text-navy">{ind.name}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted">{ind.description}</p>
            </article>
          ))}
        </div>
        <div className="mt-8 text-center">
          <Link href="/industries" className="font-bold text-electric hover:text-electric-dark">Explore industries →</Link>
        </div>
      </section>

      {/* Coaching platform */}
      <section className="bg-mist" aria-labelledby="coaching-heading">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
          <div id="coaching-heading"><SectionHeading eyebrow="Our platform" title="GServ AI Coaching Management System" description="A complete management system for coaching institutes — admissions, attendance, fees, exams, hostel, salary and franchise, all under your institute's own name." /></div>
          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {COACHING_FACILITIES.map((f) => (
              <article key={f.title} className="rounded-3xl bg-white p-7 shadow-sm">
                <span aria-hidden="true" className="text-xl text-teal">✓</span>
                <h3 className="mt-3 font-heading text-lg font-bold text-navy">{f.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted">{f.text}</p>
              </article>
            ))}
          </div>
          <div className="mt-10 rounded-3xl bg-navy p-7 text-center shadow-sm sm:p-10">
            <p className="font-heading text-xl font-extrabold text-white sm:text-2xl">₹999/month • ₹9,999/year • ₹24,999 one-time</p>
            <p className="mx-auto mt-3 max-w-2xl text-sm leading-relaxed text-slate-300 sm:text-base">Same facilities in every plan, with a 14-day free trial. AI Agent available as a ₹499/month add-on on any plan.</p>
            <a href="https://education.gserv.in" target="_blank" rel="noopener noreferrer" className="mt-6 inline-block rounded-full bg-electric px-7 py-3.5 text-sm font-bold text-white shadow-md transition hover:bg-electric-dark">See the Coaching Platform →</a>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="bg-navy" aria-labelledby="how-heading">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
          <div id="how-heading"><SectionHeading dark eyebrow="How it works" title="From first demo to daily automation" description="A simple, four-step process — no technical knowledge needed from your side." /></div>
          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map((s) => (
              <article key={s.n} className="rounded-3xl bg-white/5 p-7 ring-1 ring-white/10">
                <p className="font-heading text-3xl font-extrabold text-teal">{s.n}</p>
                <h3 className="mt-3 font-heading text-lg font-bold text-white">{s.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-300">{s.text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Why choose */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20" aria-labelledby="why-heading">
        <div id="why-heading"><SectionHeading eyebrow="Why GServ AI" title="Why choose GServ AI" /></div>
        <div className="mt-12 grid gap-6 sm:grid-cols-2">
          {WHY.map((w) => (
            <article key={w.title} className="rounded-3xl border border-slate-200 bg-white p-7 shadow-sm">
              <h3 className="font-heading text-lg font-bold text-navy">{w.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted">{w.text}</p>
            </article>
          ))}
        </div>
      </section>

      {/* Pricing */}
      <section className="bg-mist" aria-labelledby="pricing-heading">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
          <div id="pricing-heading"><SectionHeading eyebrow="Pricing" title="Simple packages, priced for your business" description="Every business is different, so we confirm pricing after understanding what you need. All packages start with a free demo." /></div>
          <div className="mt-12"><Pricing /></div>
        </div>
      </section>

      {/* Demo enquiry form */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20" aria-labelledby="demo-form-heading">
        <div className="grid gap-10 lg:grid-cols-5">
          <div className="lg:col-span-2">
            <p className="text-xs font-bold tracking-[0.2em] text-teal uppercase">Book a free demo</p>
            <h2 id="demo-form-heading" className="mt-3 font-heading text-3xl font-extrabold tracking-tight text-navy sm:text-4xl">See automation working for your business</h2>
            <p className="mt-4 leading-relaxed text-muted">Fill in the form and we will contact you to arrange a free demo. Tell us what you would like to automate — we will show you how it could work for your business.</p>
            <ul className="mt-6 space-y-2 text-sm text-navy">
              <li>✓ Free demo, no obligation</li>
              <li>✓ Based on your real enquiries</li>
              <li>✓ Clear next steps after the demo</li>
            </ul>
          </div>
          <div className="rounded-3xl border border-slate-200 bg-white p-7 shadow-sm lg:col-span-3">
            <EnquiryForm />
          </div>
        </div>
      </section>
    </>
  );
}
