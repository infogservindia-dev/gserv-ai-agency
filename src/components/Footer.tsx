import Image from "next/image";
import Link from "next/link";

export default function Footer() {
  return (
    <footer className="bg-navy text-slate-300">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:grid-cols-2 sm:px-6 lg:grid-cols-4 lg:px-8">
        <div>
          <div className="flex items-center gap-3">
            <span className="block h-11 w-11 shrink-0 overflow-hidden rounded-xl">
              <Image
                src="/logo-icon.png"
                alt="GServ AI logo"
                width={284}
                height={266}
                className="h-11 w-11 object-cover"
              />
            </span>
            <p className="font-heading text-2xl font-extrabold text-white">
              GServ <span className="text-teal">AI</span>
            </p>
          </div>
          <p className="mt-3 text-sm leading-relaxed">Automate Smarter. Grow Faster.</p>
          <p className="mt-3 text-sm leading-relaxed">
            AI automation solutions for modern businesses across India — fully online.
          </p>
        </div>
        <nav aria-label="Footer — explore">
          <h3 className="font-heading text-sm font-bold tracking-wide text-white uppercase">Explore</h3>
          <ul className="mt-4 space-y-2.5 text-sm">
            <li><Link className="hover:text-white" href="/">Home</Link></li>
            <li><Link className="hover:text-white" href="/services">Services</Link></li>
            <li><Link className="hover:text-white" href="/industries">Industries</Link></li>
            <li><Link className="hover:text-white" href="/about">About Us</Link></li>
            <li><Link className="hover:text-white" href="/contact">Contact</Link></li>
          </ul>
        </nav>
        <nav aria-label="Footer — services">
          <h3 className="font-heading text-sm font-bold tracking-wide text-white uppercase">Services</h3>
          <ul className="mt-4 space-y-2.5 text-sm">
            <li><Link className="hover:text-white" href="/services#whatsapp-ai-automation">WhatsApp AI Automation</Link></li>
            <li><Link className="hover:text-white" href="/services#ai-lead-management">AI Lead Management</Link></li>
            <li><Link className="hover:text-white" href="/services#ai-customer-support">AI Customer Support</Link></li>
            <li><Link className="hover:text-white" href="/services#business-workflow-automation">Business Workflow Automation</Link></li>
          </ul>
        </nav>
        <div>
          <h3 className="font-heading text-sm font-bold tracking-wide text-white uppercase">Get started</h3>
          <p className="mt-4 text-sm leading-relaxed">
            Book a free demo and see how AI automation could work for your business.
          </p>
          <Link href="/demo" className="mt-4 inline-block rounded-full bg-teal px-5 py-2.5 text-sm font-bold text-navy transition hover:bg-white">
            Book a Free Demo
          </Link>
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-5 text-xs text-slate-400 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <p>© 2026 GServ AI Automation Agency. All rights reserved.</p>
          <p className="flex gap-5">
            <Link className="hover:text-white" href="/privacy">Privacy Policy</Link>
            <Link className="hover:text-white" href="/terms">Terms and Conditions</Link>
          </p>
        </div>
      </div>
    </footer>
  );
}
