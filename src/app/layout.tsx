import type { Metadata } from "next";
import { Inter, Montserrat } from "next/font/google";
import "./globals.css";
import Header from "@/components/Header";
import Footer from "@/components/Footer";

const montserrat = Montserrat({
  variable: "--font-montserrat",
  subsets: ["latin"],
  weight: ["600", "700", "800"],
  display: "swap",
});

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://ai.gserv.in"),
  title: {
    default: "GServ AI — AI Automation Agency for Indian Businesses",
    template: "%s | GServ AI",
  },
  description:
    "GServ AI helps Indian businesses automate customer communication, lead management, customer support and marketing with intelligent AI solutions. Automate Smarter. Grow Faster.",
  keywords: [
    "AI automation India",
    "WhatsApp AI automation",
    "AI lead management",
    "AI customer support",
    "business automation India",
    "coaching institute automation",
  ],
  icons: {
    icon: "/logo-icon.png",
    apple: "/logo-icon.png",
  },
  openGraph: {
    type: "website",
    siteName: "GServ AI",
    title: "GServ AI — Automate Smarter. Grow Faster.",
    description:
      "AI Automation Solutions for Modern Businesses in India. Automate customer communication, leads, support and daily operations.",
    images: [
      {
        url: "/og-image.png",
        width: 1200,
        height: 800,
        alt: "GServ AI — Automate Smarter. Grow Faster.",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "GServ AI — Automate Smarter. Grow Faster.",
    description:
      "AI Automation Solutions for Modern Businesses in India.",
    images: ["/og-image.png"],
  },
  robots: { index: true, follow: true },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${montserrat.variable} ${inter.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col bg-white font-body text-ink">
        <a href="#main-content" className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-navy focus:px-4 focus:py-2 focus:text-white">
          Skip to main content
        </a>
        <Header />
        <main id="main-content" className="flex-1">{children}</main>
        <Footer />
      </body>
    </html>
  );
}
