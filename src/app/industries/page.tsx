import type { Metadata } from "next";
import Link from "next/link";
import { SectionHeading } from "@/components/Section";
import { INDUSTRIES } from "@/lib/data";

export const metadata: Metadata = {
  title: "Industries We Serve — Coaching, Education, Clinics & More",
  description:
    "GServ AI serves coaching institutes, educational centres, real estate agencies, clinics, automobile, retail and service businesses across India.",
};

export default function IndustriesPage() {
  const featured = INDUSTRIES.find((i) => i.featured)!;
  const rest = INDUSTRIES.filter((i) => !i.featured);
  return (
    <>
      <section className="bg-navy">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
          <p className="text-xs font-bold tracking-[0.2em] text-teal uppercase">Industries</p>
          <h1 className="mt-3 max-w-3xl font-heading text-4xl font-extrabold tracking-tight text-white text-balance sm:text-5xl">Automation for businesses that answer a lot of questions</h1>
          <p className="mt-4 max-w-2xl text-lg leading-relaxed text-slate-300">
            If your team answers the same customer questions every day, automation can help — whatever your industry.
          </p>
        </div>
      </section>

      {/* Featured: coaching institutes */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8" aria-labelledby="coaching-heading">
        <article className="overflow-hidden rounded-3xl border-2 border-teal bg-teal/5 shadow-sm">
          <div className="grid gap-8 p-7 sm:p-10 lg:grid-cols-2">
            <div>
              <span className="inline-block rounded-full bg-teal px-4 py-1.5 text-xs font-bold text-white">OUR FIRST FOCUS • COACHING INSTITUTES</span>
              <h2 id="coaching-heading" className="mt-4 font-heading text-3xl font-extrabold text-navy sm:text-4xl">{featured.name}</h2>
              <p className="mt-4 leading-relaxed text-muted">{featured.description}</p>
              <ul className="mt-6 space-y-2 text-sm text-ink">
                {featured.examples.map((e) => (<li key={e} className="flex gap-2"><span aria-hidden="true" className="text-teal">✓</span>{e}</li>))}
              </ul>
            </div>
            <div className="rounded-2xl bg-white p-7 shadow-sm">
              <h3 className="font-heading text-lg font-bold text-navy">A typical day, automated</h3>
              <ol className="mt-4 space-y-4 text-sm leading-relaxed text-muted">
                <li><strong className="text-navy">Morning:</strong> a parent asks about the new batch on WhatsApp — the AI assistant answers instantly with timings and fees.</li>
                <li><strong className="text-navy">Afternoon:</strong> a student enquires on the website — their details are captured and sent to your team, organised.</li>
                <li><strong className="text-navy">Evening:</strong> follow-up reminders go to students who enquired but have not enrolled yet.</li>
                <li><strong className="text-navy">Result:</strong> your team talks to serious aspirants, instead of repeating the same answers all day.</li>
              </ol>
              <Link href="/demo" className="mt-6 inline-block rounded-full bg-electric px-6 py-3 text-sm font-bold text-white hover:bg-electric-dark">Book a Free Demo for Your Institute</Link>
            </div>
          </div>
        </article>
      </section>

      <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-8">
        <SectionHeading title="Other industries we serve" description="The same approach — instant answers, organised enquiries, timely follow-ups — adapted to each business." />
        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {rest.map((ind) => (
            <article key={ind.name} className="rounded-3xl border border-slate-200 bg-white p-7 shadow-sm">
              <h3 className="font-heading text-lg font-bold text-navy">{ind.name}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted">{ind.description}</p>
              <ul className="mt-4 space-y-1.5 text-sm text-ink">
                {ind.examples.map((e) => (<li key={e} className="flex gap-2"><span aria-hidden="true" className="text-teal">•</span>{e}</li>))}
              </ul>
            </article>
          ))}
        </div>
        <div className="mt-10 rounded-3xl bg-navy p-8 text-center sm:p-10">
          <h2 className="font-heading text-2xl font-extrabold text-white">Your business not listed?</h2>
          <p className="mx-auto mt-3 max-w-xl text-slate-300">If you answer customer questions, chase follow-ups or send reminders, automation is likely to help. Book a free demo and we will tell you honestly whether it fits.</p>
          <Link href="/demo" className="mt-6 inline-block rounded-full bg-teal px-7 py-3.5 text-sm font-bold text-navy hover:bg-white">Book a Free Demo</Link>
        </div>
      </section>
    </>
  );
}
