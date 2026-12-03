"use client";

import { useState, type FormEvent } from "react";
import { BUSINESS_TYPES, SERVICE_OPTIONS } from "@/lib/data";

type Status = { kind: "idle" | "loading" | "success" | "error"; message: string };

const inputCls =
  "w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-ink outline-none transition placeholder:text-slate-400 focus:border-electric focus:ring-2 focus:ring-electric/20";

export default function EnquiryForm({ defaultService = "", compact = false }: { defaultService?: string; compact?: boolean }) {
  const [status, setStatus] = useState<Status>({ kind: "idle", message: "" });

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    // Capture the form element BEFORE any await: React nullifies the
    // synthetic event's currentTarget once the handler yields, so
    // e.currentTarget.reset() after the fetch throws
    // "TypeError: Cannot read properties of null (reading 'reset')"
    // and the catch overwrites the success message even though the
    // enquiry was already saved server-side.
    const formEl = e.currentTarget;
    setStatus({ kind: "loading", message: "Sending your enquiry…" });
    const form = new FormData(formEl);
    const payload = Object.fromEntries(form.entries());
    try {
      const res = await fetch("/api/enquiry", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setStatus({ kind: "error", message: data.error ?? "Something went wrong. Please check the form and try again." });
        return;
      }
      setStatus({ kind: "success", message: "Thank you! Your enquiry has been received. Our team will contact you soon to arrange your free demo." });
      formEl.reset();
    } catch (err) {
      // fetch() itself rejected (network error / connection dropped),
      // so we do not know whether the server saved the enquiry — the
      // first browser test saved the row even though this error showed.
      // Tell the user that plainly and ask them not to resubmit at once:
      // a second submit within 10 minutes is treated as a duplicate.
      const detail = err instanceof Error && err.message ? ` (${err.name}: ${err.message})` : "";
      console.error("GServ AI enquiry submit failed in browser", err);
      setStatus({
        kind: "error",
        message: `Could not send your enquiry. Please check your connection and try again.${detail} Your enquiry may still have been received — please wait a few minutes and do not submit again right away; our team will contact you if it came through.`,
      });
    }
  }

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-4" aria-label="Enquiry form">
      {/* Honeypot spam trap — hidden from real users */}
      <div className="hidden" aria-hidden="true">
        <label htmlFor="website">Website</label>
        <input id="website" name="website" type="text" tabIndex={-1} autoComplete="off" />
      </div>

      <div className={`grid gap-4 ${compact ? "" : "sm:grid-cols-2"}`}>
        <div>
          <label htmlFor="name" className="mb-1.5 block text-sm font-semibold text-navy">Your name *</label>
          <input id="name" name="name" required minLength={2} maxLength={100} autoComplete="name" placeholder="Full name" className={inputCls} />
        </div>
        <div>
          <label htmlFor="businessName" className="mb-1.5 block text-sm font-semibold text-navy">Business name *</label>
          <input id="businessName" name="businessName" required minLength={2} maxLength={120} autoComplete="organization" placeholder="Your business or institute name" className={inputCls} />
        </div>
        <div>
          <label htmlFor="mobile" className="mb-1.5 block text-sm font-semibold text-navy">Mobile number *</label>
          <input id="mobile" name="mobile" required inputMode="tel" autoComplete="tel" placeholder="10-digit mobile number" className={inputCls} />
          <p className="mt-1 text-xs text-muted">Indian mobile number, 10 digits starting with 6–9.</p>
        </div>
        <div>
          <label htmlFor="email" className="mb-1.5 block text-sm font-semibold text-navy">Email address *</label>
          <input id="email" name="email" type="email" required autoComplete="email" placeholder="you@example.com" className={inputCls} />
        </div>
        <div>
          <label htmlFor="businessType" className="mb-1.5 block text-sm font-semibold text-navy">Business type *</label>
          <select id="businessType" name="businessType" required defaultValue="" className={inputCls}>
            <option value="" disabled>Select your business type</option>
            {BUSINESS_TYPES.map((t) => (<option key={t} value={t}>{t}</option>))}
          </select>
        </div>
        <div>
          <label htmlFor="service" className="mb-1.5 block text-sm font-semibold text-navy">Service interested in *</label>
          <select id="service" name="service" required defaultValue={defaultService} className={inputCls}>
            <option value="" disabled>Select a service</option>
            {SERVICE_OPTIONS.map((s) => (<option key={s} value={s}>{s}</option>))}
          </select>
        </div>
      </div>
      <div>
        <label htmlFor="message" className="mb-1.5 block text-sm font-semibold text-navy">Message</label>
        <textarea id="message" name="message" rows={4} maxLength={1000} placeholder="Tell us briefly what you would like to automate…" className={inputCls} />
      </div>

      {status.kind !== "idle" && (
        <div
          role={status.kind === "error" ? "alert" : "status"}
          className={`rounded-xl px-4 py-3 text-sm font-medium ${
            status.kind === "success" ? "bg-teal/10 text-teal-800" : status.kind === "error" ? "bg-red-50 text-red-700" : "bg-mist text-navy"
          }`}
        >
          {status.message}
        </div>
      )}

      <button
        type="submit"
        disabled={status.kind === "loading"}
        className="w-full rounded-full bg-electric px-6 py-3.5 text-sm font-bold text-white shadow-sm transition hover:bg-electric-dark disabled:opacity-60 sm:w-auto"
      >
        {status.kind === "loading" ? "Sending…" : "Submit Enquiry"}
      </button>
      <p className="text-xs leading-relaxed text-muted">
        By submitting, you agree to be contacted about your enquiry. We do not share your details with others. See our <a className="underline" href="/privacy">Privacy Policy</a>.
      </p>
    </form>
  );
}
