import Link from "next/link";
import { PRICING } from "@/lib/data";

export default function Pricing() {
  return (
    <div className="grid gap-6 md:grid-cols-3">
      {PRICING.map((plan, i) => (
        <article
          key={plan.name}
          className={`flex flex-col rounded-3xl border p-7 ${
            i === 1 ? "border-electric bg-navy text-white shadow-xl" : "border-slate-200 bg-white shadow-sm"
          }`}
        >
          {i === 1 && (
            <span className="mb-4 w-fit rounded-full bg-teal px-3 py-1 text-xs font-bold text-navy">MOST POPULAR</span>
          )}
          <h3 className={`font-heading text-xl font-bold ${i === 1 ? "text-white" : "text-navy"}`}>{plan.name}</h3>
          <p className={`mt-2 text-sm leading-relaxed ${i === 1 ? "text-slate-300" : "text-muted"}`}>{plan.description}</p>
          <p className={`mt-5 font-heading text-2xl font-extrabold ${i === 1 ? "text-white" : "text-navy"}`}>Contact for Pricing</p>
          <p className={`mt-1 text-xs ${i === 1 ? "text-slate-300" : "text-muted"}`}>Best for: {plan.bestFor}</p>
          <ul className="mt-6 flex-1 space-y-3 text-sm">
            {plan.features.map((f) => (
              <li key={f} className="flex gap-2">
                <span aria-hidden="true" className="text-teal">✓</span>
                <span className={i === 1 ? "text-slate-200" : ""}>{f}</span>
              </li>
            ))}
          </ul>
          <div className="mt-7 flex flex-col gap-2">
            <Link href="/demo" className={`rounded-full px-5 py-3 text-center text-sm font-bold ${i === 1 ? "bg-teal text-navy hover:bg-white" : "bg-electric text-white hover:bg-electric-dark"}`}>
              Book a Free Demo
            </Link>
            <Link href="/contact" className={`rounded-full border px-5 py-3 text-center text-sm font-bold ${i === 1 ? "border-white/30 text-white hover:bg-white/10" : "border-slate-200 text-navy hover:bg-mist"}`}>
              Enquire About Pricing
            </Link>
          </div>
        </article>
      ))}
    </div>
  );
}
