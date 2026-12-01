import Image from "next/image";
import Link from "next/link";

const NAV = [
  { href: "/", label: "Home" },
  { href: "/services", label: "Services" },
  { href: "/industries", label: "Industries" },
  { href: "/about", label: "About Us" },
  { href: "/contact", label: "Contact" },
];

export default function Header() {
  return (
    <header className="sticky top-0 z-40 border-b border-slate-100 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-4 sm:px-6 lg:px-8">
        <Link href="/" className="flex items-center gap-2" aria-label="GServ AI — home">
          <Image
            src="/logo-horizontal.png"
            alt="GServ AI — Automate Smarter. Grow Faster."
            width={964}
            height={240}
            priority
            className="h-10 w-auto sm:h-11"
          />
        </Link>
        <nav aria-label="Main navigation" className="hidden items-center gap-7 md:flex">
          {NAV.map((item) => (
            <Link key={item.href} href={item.href} className="text-sm font-medium text-slate-600 transition hover:text-electric">
              {item.label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-3">
          <Link
            href="/demo"
            className="rounded-full bg-electric px-4 py-2.5 text-xs font-bold tracking-wide text-white shadow-sm transition hover:bg-electric-dark sm:px-5 sm:text-sm"
          >
            GET A FREE DEMO
          </Link>
        </div>
      </div>
      <nav aria-label="Mobile navigation" className="flex gap-5 overflow-x-auto border-t border-slate-100 px-4 py-2.5 md:hidden">
        {NAV.map((item) => (
          <Link key={item.href} href={item.href} className="whitespace-nowrap text-sm font-medium text-slate-600 hover:text-electric">
            {item.label}
          </Link>
        ))}
      </nav>
    </header>
  );
}
