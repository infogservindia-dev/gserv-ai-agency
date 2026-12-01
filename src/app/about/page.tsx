import type { Metadata } from "next";
import Link from "next/link";
import { SectionHeading } from "@/components/Section";

export const metadata: Metadata = {
  title: "About Us — GServ AI Automation Agency",
  description:
    "GServ AI is a fully online AI automation agency serving businesses across India, starting with coaching institutes. Learn what we do and how we work.",
};

export default function AboutPage() {
  return (
    <>
      <section className="bg-navy">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
          <p className="text-xs font-bold tracking-[0.2em] text-teal uppercase">About Us</p>
          <h1 className="mt-3 max-w-3xl font-heading text-4xl font-extrabold tracking-tight text-white text-balance sm:text-5xl">Practical AI automation for Indian businesses</h1>
          <p className="mt-4 max-w-2xl text-lg leading-relaxed text-slate-300">GServ AI is a fully online AI automation agency serving businesses across India.</p>
        </div>
      </section>

      <section className="mx-auto max-w-4xl px-4 py-16 sm:px-6 lg:px-8">
        <h2 className="font-heading text-2xl font-extrabold text-navy sm:text-3xl">What we do</h2>
        <p className="mt-4 leading-relaxed text-muted">
          We help businesses automate customer communication, lead management, customer support and marketing operations using intelligent AI solutions. Our work is focused on the everyday tasks that take up your team&apos;s time — answering the same questions, capturing enquiries, following up, sending reminders — and making those tasks run automatically, reliably and in your business&apos;s own words.
        </p>
        <h2 className="mt-10 font-heading text-2xl font-extrabold text-navy sm:text-3xl">Who we serve first</h2>
        <p className="mt-4 leading-relaxed text-muted">
          We work with all kinds of businesses, starting with coaching institutes. Coaching institutes receive a large number of enquiries about courses, batches, fees and timings, and answering them quickly makes a real difference to admissions. That is where we began — and the same approach now serves educational centres, real estate agencies, clinics, automobile, retail and service businesses.
        </p>
        <h2 className="mt-10 font-heading text-2xl font-extrabold text-navy sm:text-3xl">How we work</h2>
        <div className="mt-6 grid gap-6 sm:grid-cols-2">
          {[
            { t: "Start with your real work", d: "We look at the questions you actually receive and the tasks that repeat, before suggesting any automation." },
            { t: "Show, then set up", d: "You see a free demo based on your business first. Only then do we configure anything." },
            { t: "Your words, your process", d: "Automation uses your own FAQs, timings, fees and processes — not generic replies." },
            { t: "Honest about readiness", d: "We only describe a service or integration as working once it has actually been implemented and tested." },
          ].map((x) => (
            <article key={x.t} className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
              <h3 className="font-heading text-lg font-bold text-navy">{x.t}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted">{x.d}</p>
            </article>
          ))}
        </div>
        <div className="mt-12 rounded-3xl bg-mist p-8 text-center">
          <SectionHeading title="Want to see what automation could do for your business?" />
          <Link href="/demo" className="mt-6 inline-block rounded-full bg-electric px-7 py-3.5 text-sm font-bold text-white hover:bg-electric-dark">Book a Free Demo</Link>
        </div>
      </section>
    </>
  );
}
