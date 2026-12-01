import type { Metadata } from "next";
import EnquiryForm from "@/components/EnquiryForm";

export const metadata: Metadata = {
  title: "Contact Us — GServ AI",
  description:
    "Contact GServ AI about AI automation for your business. Send an enquiry and our team will get back to you to arrange a free demo.",
};

export default function ContactPage() {
  return (
    <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
      <div className="grid gap-10 lg:grid-cols-5">
        <div className="lg:col-span-2">
          <p className="text-xs font-bold tracking-[0.2em] text-teal uppercase">Contact</p>
          <h1 className="mt-3 font-heading text-4xl font-extrabold tracking-tight text-navy sm:text-5xl">Talk to us about automation</h1>
          <p className="mt-4 leading-relaxed text-muted">
            Send an enquiry using the form and our team will contact you to discuss your business and arrange a free demo if you would like one.
          </p>
          <div className="mt-8 space-y-4 text-sm leading-relaxed">
            <p><strong className="text-navy">What happens next?</strong><br /><span className="text-muted">We read your enquiry, then contact you by phone or email to understand what you need.</span></p>
            <p><strong className="text-navy">How soon?</strong><br /><span className="text-muted">We aim to respond to enquiries promptly during working days.</span></p>
            <p><strong className="text-navy">Is the demo really free?</strong><br /><span className="text-muted">Yes — the demo is free, with no obligation to buy anything.</span></p>
          </div>
        </div>
        <div className="rounded-3xl border border-slate-200 bg-white p-7 shadow-sm lg:col-span-3">
          <EnquiryForm />
        </div>
      </div>
    </section>
  );
}
