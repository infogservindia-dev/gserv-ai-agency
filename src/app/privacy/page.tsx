import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Privacy Policy — GServ AI",
  description: "How GServ AI collects, uses and protects information you share through our website enquiry and demo forms.",
};

export default function PrivacyPage() {
  return (
    <article className="mx-auto max-w-4xl px-4 py-16 sm:px-6 lg:px-8">
      <h1 className="font-heading text-4xl font-extrabold tracking-tight text-navy">Privacy Policy</h1>
      <p className="mt-3 text-sm text-muted">Last updated: 1 December 2026</p>
      <div className="mt-8 space-y-6 leading-relaxed text-muted">
        <section><h2 className="font-heading text-xl font-bold text-navy">1. Information we collect</h2><p className="mt-2">When you submit an enquiry or book a demo through this website, we collect the information you provide: your name, business name, mobile number, email address, business type, the service you are interested in, and any message you write.</p></section>
        <section><h2 className="font-heading text-xl font-bold text-navy">2. How we use it</h2><p className="mt-2">We use this information only to respond to your enquiry, arrange and conduct a demo, and discuss our services with you. We do not sell your personal information.</p></section>
        <section><h2 className="font-heading text-xl font-bold text-navy">3. Sharing</h2><p className="mt-2">We do not share your personal information with other businesses for marketing. We may share it only where required by law, or with a service provider acting on our instructions to deliver a service you requested — for example, to send you a message you asked for.</p></section>
        <section><h2 className="font-heading text-xl font-bold text-navy">4. Storage and security</h2><p className="mt-2">We take reasonable steps to keep the information you submit secure and to limit access to people who need it to respond to you. No method of transmission over the internet is completely secure, so we cannot guarantee absolute security.</p></section>
        <section><h2 className="font-heading text-xl font-bold text-navy">5. Your choices</h2><p className="mt-2">You may ask us to correct or delete the personal information you submitted, or to stop contacting you, by writing to us through the contact form on this website.</p></section>
        <section><h2 className="font-heading text-xl font-bold text-navy">6. Changes to this policy</h2><p className="mt-2">If we change this policy, we will update the date above. Continued use of the website after a change means you accept the updated policy.</p></section>
        <section><h2 className="font-heading text-xl font-bold text-navy">7. Contact</h2><p className="mt-2">For any question about this policy, please use the enquiry form on our Contact page.</p></section>
      </div>
    </article>
  );
}
