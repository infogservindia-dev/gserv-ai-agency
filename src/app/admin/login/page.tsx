"use client";

import { useState, type FormEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense } from "react";

/**
 * Admin sign-in page (Phase 4). Email + password via Supabase Auth.
 * Posts to /api/admin/login; on success goes to /admin.
 * Shown when there is no admin session (see src/proxy.ts and
 * src/app/admin/page.tsx). No admin functionality lives on this page.
 */
function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [error, setError] = useState(
    searchParams.get("error") === "not-authorised"
      ? "This account is not authorised for admin access."
      : searchParams.get("error") === "signed-out"
        ? "You have been signed out."
        : ""
  );
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setLoading(true);
    const form = new FormData(e.currentTarget);
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: form.get("email"),
          password: form.get("password"),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error ?? "Could not sign in. Please try again.");
        setLoading(false);
        return;
      }
      router.push("/admin");
      router.refresh();
    } catch {
      setError("Could not sign in. Please check your connection and try again.");
      setLoading(false);
    }
  }

  return (
    <section className="mx-auto max-w-md px-4 py-16 sm:py-24">
      <h1 className="font-heading text-3xl font-bold text-navy">Admin sign in</h1>
      <p className="mt-2 text-sm leading-relaxed text-muted">
        Sign in with your GServ AI admin account to view enquiries. This area is for administrators only.
      </p>
      <form onSubmit={onSubmit} className="mt-8 space-y-4">
        <div>
          <label htmlFor="email" className="mb-1.5 block text-sm font-semibold text-navy">Email address</label>
          <input
            id="email"
            name="email"
            type="email"
            required
            autoComplete="email"
            placeholder="admin@example.com"
            className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-ink outline-none transition placeholder:text-slate-400 focus:border-electric focus:ring-2 focus:ring-electric/20"
          />
        </div>
        <div>
          <label htmlFor="password" className="mb-1.5 block text-sm font-semibold text-navy">Password</label>
          <input
            id="password"
            name="password"
            type="password"
            required
            autoComplete="current-password"
            placeholder="Your admin password"
            className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-ink outline-none transition placeholder:text-slate-400 focus:border-electric focus:ring-2 focus:ring-electric/20"
          />
        </div>
        {error && (
          <div role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
            {error}
          </div>
        )}
        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-full bg-electric px-6 py-3.5 text-sm font-bold text-white shadow-sm transition hover:bg-electric-dark disabled:opacity-60"
        >
          {loading ? "Signing in…" : "Sign in"}
        </button>
      </form>
      <p className="mt-6 text-xs leading-relaxed text-muted">
        The admin account is created in the new gserv-ai-agency Supabase project (Authentication → Users). If you see “Admin login is not set up yet”, the Supabase project has not been connected.
      </p>
    </section>
  );
}

export default function AdminLoginPage() {
  return (
    <Suspense>
      <LoginForm />
    </Suspense>
  );
}
