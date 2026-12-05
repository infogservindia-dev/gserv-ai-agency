import type { Metadata } from "next";
import LiveDemo from "@/components/LiveDemo";

export const metadata: Metadata = {
  title: "Try the Live Demo — GServ AI",
  description:
    "Try each GServ AI service yourself — WhatsApp replies, lead management, customer support, social media posts, workflows, enquiry automation and website previews. A simulated example, free to try.",
};

export default function LiveDemoPage() {
  return (
    <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
      <p className="text-xs font-bold tracking-[0.2em] text-teal uppercase">Live demo</p>
      <h1 className="mt-3 font-heading text-4xl font-extrabold tracking-tight text-navy sm:text-5xl">
        Try it yourself
      </h1>
      <p className="mt-4 max-w-2xl leading-relaxed text-muted">
        Pick a service below and try a small simulated example — right here in your browser. Nothing you type here is
        saved or sent anywhere.
      </p>
      <div className="mt-8">
        <LiveDemo />
      </div>
    </section>
  );
}
