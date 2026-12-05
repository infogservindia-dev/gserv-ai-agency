import type { Metadata } from "next";
import Link from "next/link";
import EnquiryForm from "@/components/EnquiryForm";

export const metadata: Metadata = {
  title: "Book a Free Demo — GServ AI",
  description:
    "Book a free demo with GServ AI and see how AI automation could handle your business's enquiries, leads and customer support.",
};

export default function DemoPage() {
  return (
    <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
      <div className="grid gap-10 lg:grid-cols-5">
        <div className="lg:col-span-2">
          <p className="text-xs font-bold tracking-[0.2em] text-teal uppercase">Free demo</p>
          <h1 className="mt-3 font-heading text-4xl font-extrabold tracking-tight text-navy sm:text-5xl">Book a Free Demo</h1>
          <p className="mt-4 leading-relaxed text-muted">
            See how AI automation would work for your business — using your real enquiries, not a generic script.
          </p>
          <h2 className="mt-8 font-heading text-lg font-bold text-navy">What you will see in the demo</h2>
          <ul className="mt-3 space-y-2 text-sm leading-relaxed text-muted">
            <li>✓ How an AI assistant answers your customers&apos; common questions</li>
            <li>✓ How enquiries are captured and organised for your team</li>
            <li>✓ How follow-ups and reminders work</li>
            <li>✓ What it would take to set this up for your business</li>
          </ul>
          <p className="mt-6 text-sm text-muted">The demo is free and there is no obligation to buy anything afterwards.</p>
          <Link href="/live-demo" className="mt-6 inline-block rounded-full border border-electric bg-white px-7 py-3.5 text-sm font-bold text-electric transition hover:bg-electric/5">
            Try the live demo →
          </Link>
        </div>
        <div className="rounded-3xl border border-slate-200 bg-white p-7 shadow-sm lg:col-span-3">
          <EnquiryForm />
        </div>
      </div>
    </section>
  );
}
