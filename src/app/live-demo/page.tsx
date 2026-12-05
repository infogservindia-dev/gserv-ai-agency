import type { Metadata } from "next";
import Link from "next/link";
import LiveDemo from "@/components/LiveDemo";

export const metadata: Metadata = {
  title: "Try the Live Demo — GServ AI",
  description:
    "Try each GServ AI service yourself — WhatsApp replies, lead management, customer support, social media posts, workflows, enquiry automation and website previews. A simulated example, free to try.",
};

export default function LiveDemoPage() {
  return (
    <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-16 lg:px-8">
      <div className="rounded-3xl bg-gradient-to-br from-navy via-navy to-electric/80 px-6 py-10 text-center shadow-xl sm:px-10 sm:py-12">
        <p className="inline-block rounded-full border border-white/30 bg-white/10 px-4 py-1.5 text-[11px] font-bold tracking-[0.2em] text-white">
          INTERACTIVE AI DEMO
        </p>
        <h1 className="mx-auto mt-5 max-w-3xl font-heading text-4xl font-extrabold tracking-tight text-white sm:text-5xl">
          Experience AI Automation in Action
        </h1>
        <p className="mx-auto mt-4 max-w-2xl text-base leading-relaxed text-slate-200 sm:text-lg">
          Explore how intelligent automation can transform your business operations.
        </p>
        <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Link
            href="/contact"
            className="rounded-full bg-teal px-7 py-3.5 text-sm font-bold text-white shadow-lg transition hover:opacity-90"
          >
            Get Automation for My Business
          </Link>
          <Link
            href="/services"
            className="rounded-full border border-white/40 px-7 py-3.5 text-sm font-bold text-white transition hover:bg-white/10"
          >
            Explore Our Services
          </Link>
        </div>
      </div>

      <div className="mt-6 rounded-2xl border border-teal/30 bg-teal/5 px-5 py-4">
        <p className="text-sm leading-relaxed text-navy">
          <span className="font-bold">Please note: </span>
          These interactive demos illustrate how GServ AI automation can work. Unless explicitly connected to a live
          integration, all actions and data are simulated.
        </p>
      </div>

      <div className="mt-8">
        <LiveDemo />
      </div>
    </section>
  );
}
