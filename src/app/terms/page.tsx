import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Terms and Conditions — GServ AI",
  description: "The terms that apply to using the GServ AI website and to booking a free demo or enquiry.",
};

export default function TermsPage() {
  return (
    <article className="mx-auto max-w-4xl px-4 py-16 sm:px-6 lg:px-8">
      <h1 className="font-heading text-4xl font-extrabold tracking-tight text-navy">Terms and Conditions</h1>
      <p className="mt-3 text-sm text-muted">Last updated: 1 December 2026</p>
      <div className="mt-8 space-y-6 leading-relaxed text-muted">
        <section><h2 className="font-heading text-xl font-bold text-navy">1. About this website</h2><p className="mt-2">This website is operated by GServ AI Automation Agency, a fully online AI automation agency serving businesses in India. It describes our services and lets you send an enquiry or book a free demo.</p></section>
        <section><h2 className="font-heading text-xl font-bold text-navy">2. Demos and enquiries</h2><p className="mt-2">A free demo is an introduction to our services based on the information you provide. It does not create a contract, and it does not guarantee any particular result, number of leads, or amount of time saved. Any service, price or timeline is agreed separately in writing after the demo.</p></section>
        <section><h2 className="font-heading text-xl font-bold text-navy">3. Pricing</h2><p className="mt-2">Prices are shown as &ldquo;Contact for Pricing&rdquo; because they depend on the services, channels and setup your business needs. The price that applies to you is the price confirmed to you in writing before work begins.</p></section>
        <section><h2 className="font-heading text-xl font-bold text-navy">4. Accuracy of information</h2><p className="mt-2">We try to keep the information on this website accurate and up to date. We describe a service or integration as operational only after it has actually been implemented and tested. We may update the website at any time without notice.</p></section>
        <section><h2 className="font-heading text-xl font-bold text-navy">5. Acceptable use</h2><p className="mt-2">You agree not to use this website or its forms to send false, misleading or unlawful information, to spam, or to interfere with the website or its services.</p></section>
        <section><h2 className="font-heading text-xl font-bold text-navy">6. Intellectual property</h2><p className="mt-2">The text, design and content of this website belong to GServ AI unless stated otherwise. You may not copy or reuse them for commercial purposes without our permission.</p></section>
        <section><h2 className="font-heading text-xl font-bold text-navy">7. Liability</h2><p className="mt-2">To the extent permitted by law, we are not liable for any loss arising from your use of this website, or from relying on general information on it. Specific services are governed by the separate written agreement for those services.</p></section>
        <section><h2 className="font-heading text-xl font-bold text-navy">8. Governing law</h2><p className="mt-2">These terms are governed by the laws of India.</p></section>
        <section><h2 className="font-heading text-xl font-bold text-navy">9. Contact</h2><p className="mt-2">For any question about these terms, please use the enquiry form on our Contact page.</p></section>
      </div>
    </article>
  );
}
