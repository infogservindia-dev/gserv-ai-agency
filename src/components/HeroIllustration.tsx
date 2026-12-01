/** Lightweight inline SVG hero illustration — no stock photos, no external images. */
export default function HeroIllustration() {
  return (
    <div className="relative" role="img" aria-label="Illustration of AI automation connecting customer messages, leads and support">
      <div className="animate-float rounded-3xl bg-white p-5 shadow-2xl ring-1 ring-slate-100 sm:p-6">
        <div className="flex items-center gap-3 border-b border-slate-100 pb-4">
          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-teal/15 text-lg">🤖</span>
          <div>
            <p className="font-heading text-sm font-bold text-navy">GServ AI Assistant</p>
            <p className="text-xs text-teal">● Online — replying instantly</p>
          </div>
          <span className="ml-auto rounded-full bg-mist px-3 py-1 text-xs font-semibold text-navy">WhatsApp</span>
        </div>
        <div className="space-y-3 py-4 text-sm">
          <div className="max-w-[85%] rounded-2xl rounded-bl-sm bg-mist px-4 py-3 text-slate-700">
            Hi! What are the fees for the Class 10 batch?
          </div>
          <div className="ml-auto max-w-[85%] rounded-2xl rounded-br-sm bg-electric px-4 py-3 text-white">
            The Class 10 batch runs on weekdays and weekends. Shall I share the timings and fee details?
          </div>
          <div className="max-w-[85%] rounded-2xl rounded-bl-sm bg-mist px-4 py-3 text-slate-700">
            Yes, please. And how do I enrol?
          </div>
        </div>
        <div className="flex flex-wrap gap-2 border-t border-slate-100 pt-4">
          <span className="rounded-full bg-teal/10 px-3 py-1 text-xs font-semibold text-teal-700">Lead captured ✓</span>
          <span className="rounded-full bg-electric/10 px-3 py-1 text-xs font-semibold text-electric">Follow-up scheduled ✓</span>
          <span className="rounded-full bg-mist px-3 py-1 text-xs font-semibold text-navy">Team notified ✓</span>
        </div>
      </div>
      <div className="absolute -bottom-5 -left-3 hidden rounded-2xl bg-navy px-4 py-3 text-white shadow-xl sm:block">
        <p className="text-xs text-slate-300">Enquiries answered</p>
        <p className="font-heading text-sm font-bold">Day &amp; night, automatically</p>
      </div>
    </div>
  );
}
