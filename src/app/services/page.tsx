import type { Metadata } from "next";
import Link from "next/link";
import { SectionHeading } from "@/components/Section";
import { SERVICES } from "@/lib/data";

export const metadata: Metadata = {
  title: "Our Services — AI Automation for Indian Businesses",
  description:
    "WhatsApp AI Automation, AI Lead Management, AI Customer Support, Social Media Marketing Automation, Business Workflow Automation and Website Enquiry Automation from GServ AI.",
};

export default function ServicesPage() {
  return (
    <>
      <section className="bg-navy">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
          <p className="text-xs font-bold tracking-[0.2em] text-teal uppercase">Services</p>
          <h1 className="mt-3 max-w-3xl font-heading text-4xl font-extrabold tracking-tight text-white text-balance sm:text-5xl">AI services that take care of the repetitive work</h1>
          <p className="mt-4 max-w-2xl text-lg leading-relaxed text-slate-300">
            Each service is set up around your business — your questions, your timings, your processes. Book a free demo to see any service working with your real enquiries.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-7xl space-y-8 px-4 py-16 sm:px-6 lg:px-8">
        {SERVICES.map((s, i) => (
          <article key={s.slug} id={s.slug} className="scroll-mt-28 rounded-3xl border border-slate-200 bg-white p-7 shadow-sm sm:p-9">
            <div className="flex flex-col gap-6 lg:flex-row lg:gap-12">
              <div className="lg:w-2/3">
                <p className="text-xs font-bold tracking-widest text-teal uppercase">Service {i + 1} of {SERVICES.length}</p>
                <h2 className="mt-2 font-heading text-2xl font-extrabold text-navy sm:text-3xl">{s.title}</h2>
                <p className="mt-3 leading-relaxed text-muted">{s.what}</p>
                <h3 className="mt-6 font-heading text-base font-bold text-navy">Business benefits</h3>
                <ul className="mt-3 space-y-2 text-sm leading-relaxed text-ink">
                  {s.benefits.map((b) => (<li key={b} className="flex gap-2"><span aria-hidden="true" className="text-teal">✓</span>{b}</li>))}
                </ul>
              </div>
              <div className="rounded-2xl bg-mist p-6 lg:w-1/3">
                <h3 className="font-heading text-base font-bold text-navy">See it in action</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted">Book a free demo and we will show you how {s.title} would handle your business&apos;s enquiries.</p>
                <Link href="/demo" className="mt-5 inline-block rounded-full bg-electric px-5 py-3 text-sm font-bold text-white hover:bg-electric-dark">Request a Demo</Link>
                <Link href="/contact" className="mt-3 block text-sm font-bold text-electric hover:text-electric-dark">Ask a question →</Link>
              </div>
            </div>
          </article>
        ))}
      </section>

      <section className="bg-mist">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
          <SectionHeading title="Not sure which service you need?" description="That is normal. Book a free demo, tell us what takes up your team's time, and we will suggest the simplest place to start." />
          <div className="mt-8 text-center">
            <Link href="/demo" className="inline-block rounded-full bg-electric px-7 py-3.5 text-sm font-bold text-white hover:bg-electric-dark">Book a Free Demo</Link>
          </div>
          <p className="mt-6 text-center text-xs leading-relaxed text-muted">
            Note: we describe a service or integration as operational only after it has actually been implemented and tested for your business.
          </p>
        </div>
      </section>
    </>
  );
}
