"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { BUSINESS_TYPES, SERVICE_OPTIONS } from "@/lib/data";
import { ENQUIRY_STATUSES, type Enquiry, type EnquiryStatus } from "@/lib/admin";

const inputCls =
  "rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-ink outline-none transition placeholder:text-slate-400 focus:border-electric focus:ring-2 focus:ring-electric/20";

const STATUS_STYLES: Record<EnquiryStatus, string> = {
  New: "bg-electric/10 text-electric",
  Contacted: "bg-amber-50 text-amber-700",
  "Demo Scheduled": "bg-teal/10 text-teal-800",
  Interested: "bg-violet-50 text-violet-700",
  Converted: "bg-green-50 text-green-700",
  Lost: "bg-slate-100 text-slate-500",
};

function formatDate(value: string) {
  try {
    return new Date(value).toLocaleString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return value;
  }
}

/**
 * Admin dashboard (Phase 4) — view, search/filter, update status and
 * internal notes, and sign out. All data comes from /api/admin/enquiries,
 * which requires an admin session; this component never talks to Supabase
 * directly and never sees any key.
 */
export default function AdminDashboard({
  initialEnquiries,
  initialTotal,
  allowListConfigured,
  adminEmail,
}: {
  initialEnquiries: Enquiry[];
  initialTotal: number;
  allowListConfigured: boolean;
  adminEmail: string | null;
}) {
  const router = useRouter();
  const [enquiries, setEnquiries] = useState<Enquiry[]>(initialEnquiries);
  const [total, setTotal] = useState(initialTotal);
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("");
  const [businessType, setBusinessType] = useState("");
  const [service, setService] = useState("");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [selected, setSelected] = useState<Enquiry | null>(null);
  const [editStatus, setEditStatus] = useState<EnquiryStatus>("New");
  const [editNotes, setEditNotes] = useState("");
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState("");

  const pageSize = 20;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    const params = new URLSearchParams({ page: String(page), limit: String(pageSize) });
    if (q.trim()) params.set("q", q.trim());
    if (status) params.set("status", status);
    if (businessType) params.set("business_type", businessType);
    if (service) params.set("service", service);
    try {
      const res = await fetch(`/api/admin/enquiries?${params}`);
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (res.status === 401) {
          router.push("/admin/login");
          return;
        }
        setError(data.error ?? "Could not load enquiries.");
        return;
      }
      setEnquiries(data.enquiries ?? []);
      setTotal(data.total ?? 0);
    } catch {
      setError("Could not load enquiries. Please check your connection and try again.");
    } finally {
      setLoading(false);
    }
  }, [page, q, status, businessType, service, router]);

  useEffect(() => {
    load();
  }, [load]);

  function openDetail(enquiry: Enquiry) {
    setSelected(enquiry);
    setEditStatus(enquiry.status);
    setEditNotes(enquiry.internal_notes ?? "");
    setSaveMessage("");
  }

  async function saveDetail() {
    if (!selected) return;
    setSaving(true);
    setSaveMessage("");
    try {
      const res = await fetch(`/api/admin/enquiries/${selected.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: editStatus, internal_notes: editNotes }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setSaveMessage(data.error ?? "Could not save the changes.");
        setSaving(false);
        return;
      }
      const updated = data.enquiry as Enquiry;
      setEnquiries((rows) => rows.map((r) => (r.id === updated.id ? updated : r)));
      setSelected(updated);
      setSaveMessage("Saved.");
    } catch {
      setSaveMessage("Could not save the changes. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  async function logout() {
    await fetch("/api/admin/logout", { method: "POST" }).catch(() => {});
    router.push("/admin/login?error=signed-out");
    router.refresh();
  }

  return (
    <section className="mx-auto max-w-6xl px-4 py-10 sm:py-14">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-heading text-3xl font-bold text-navy">Enquiries</h1>
          <p className="mt-1 text-sm text-muted">
            {total} {total === 1 ? "enquiry" : "enquiries"} in total
            {adminEmail ? ` · signed in as ${adminEmail}` : ""}
          </p>
        </div>
        <button
          onClick={logout}
          className="rounded-full border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-navy transition hover:border-electric hover:text-electric"
        >
          Log out
        </button>
      </div>

      {!allowListConfigured && (
        <div role="alert" className="mt-6 rounded-xl bg-amber-50 px-4 py-3 text-sm font-medium text-amber-800">
          Warning: the admin allow-list (ADMIN_EMAILS) is not set, so any authenticated user can access this dashboard.
          Set ADMIN_EMAILS in Vercel before this dashboard goes live, and tighten the database policies (see README, Phase 4).
        </div>
      )}

      {/* Search and filters */}
      <div className="mt-6 grid gap-3 rounded-2xl bg-mist p-4 sm:grid-cols-2 lg:grid-cols-4">
        <input
          value={q}
          onChange={(e) => { setQ(e.target.value); setPage(1); }}
          placeholder="Search name, business, email, mobile…"
          aria-label="Search enquiries"
          className={inputCls}
        />
        <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} aria-label="Filter by status" className={inputCls}>
          <option value="">All statuses</option>
          {ENQUIRY_STATUSES.map((s) => (<option key={s} value={s}>{s}</option>))}
        </select>
        <select value={businessType} onChange={(e) => { setBusinessType(e.target.value); setPage(1); }} aria-label="Filter by business type" className={inputCls}>
          <option value="">All business types</option>
          {BUSINESS_TYPES.map((t) => (<option key={t} value={t}>{t}</option>))}
        </select>
        <select value={service} onChange={(e) => { setService(e.target.value); setPage(1); }} aria-label="Filter by service" className={inputCls}>
          <option value="">All services</option>
          {SERVICE_OPTIONS.map((s) => (<option key={s} value={s}>{s}</option>))}
        </select>
      </div>

      {error && (
        <div role="alert" className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700">{error}</div>
      )}

      {/* List */}
      <div className="mt-6 overflow-x-auto rounded-2xl border border-slate-100 bg-white shadow-sm">
        <table className="w-full min-w-[720px] text-left text-sm">
          <thead>
            <tr className="border-b border-slate-100 bg-mist/60 text-xs uppercase tracking-wide text-muted">
              <th className="px-4 py-3 font-semibold">Customer</th>
              <th className="px-4 py-3 font-semibold">Business</th>
              <th className="px-4 py-3 font-semibold">Service</th>
              <th className="px-4 py-3 font-semibold">Status</th>
              <th className="px-4 py-3 font-semibold">Received</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={5} className="px-4 py-8 text-center text-muted">Loading enquiries…</td></tr>
            ) : enquiries.length === 0 ? (
              <tr><td colSpan={5} className="px-4 py-8 text-center text-muted">No enquiries match these filters yet.</td></tr>
            ) : (
              enquiries.map((e) => (
                <tr key={e.id} onClick={() => openDetail(e)} className="cursor-pointer border-b border-slate-50 transition last:border-0 hover:bg-mist/60">
                  <td className="px-4 py-3">
                    <div className="font-semibold text-navy">{e.customer_name}</div>
                    <div className="text-xs text-muted">{e.email} · {e.mobile_number}</div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="text-ink">{e.business_name}</div>
                    <div className="text-xs text-muted">{e.business_type}</div>
                  </td>
                  <td className="px-4 py-3 text-ink">{e.interested_service}</td>
                  <td className="px-4 py-3">
                    <span className={`inline-block rounded-full px-3 py-1 text-xs font-bold ${STATUS_STYLES[e.status] ?? "bg-slate-100 text-slate-500"}`}>{e.status}</span>
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap text-muted">{formatDate(e.created_at)}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      <div className="mt-4 flex items-center justify-between text-sm text-muted">
        <span>Page {page} of {totalPages}</span>
        <div className="flex gap-2">
          <button disabled={page <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))} className="rounded-full border border-slate-200 bg-white px-4 py-2 font-semibold text-navy disabled:opacity-50">Previous</button>
          <button disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)} className="rounded-full border border-slate-200 bg-white px-4 py-2 font-semibold text-navy disabled:opacity-50">Next</button>
        </div>
      </div>

      {/* Detail panel */}
      {selected && (
        <div className="mt-8 rounded-2xl border border-slate-100 bg-white p-6 shadow-sm" aria-label="Enquiry details">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <h2 className="font-heading text-xl font-bold text-navy">{selected.customer_name} — {selected.business_name}</h2>
            <button onClick={() => setSelected(null)} className="text-sm font-semibold text-muted underline">Close</button>
          </div>
          <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
            <div><dt className="font-semibold text-navy">Mobile</dt><dd className="text-ink">{selected.mobile_number}</dd></div>
            <div><dt className="font-semibold text-navy">Email</dt><dd className="text-ink">{selected.email}</dd></div>
            <div><dt className="font-semibold text-navy">Business type</dt><dd className="text-ink">{selected.business_type}</dd></div>
            <div><dt className="font-semibold text-navy">Service</dt><dd className="text-ink">{selected.interested_service}</dd></div>
            <div><dt className="font-semibold text-navy">Received</dt><dd className="text-ink">{formatDate(selected.created_at)}</dd></div>
            <div><dt className="font-semibold text-navy">Last updated</dt><dd className="text-ink">{formatDate(selected.updated_at)}</dd></div>
          </dl>
          <div className="mt-4">
            <dt className="text-sm font-semibold text-navy">Message</dt>
            <dd className="mt-1 whitespace-pre-wrap rounded-xl bg-mist px-4 py-3 text-sm text-ink">{selected.message || "—"}</dd>
          </div>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="edit-status" className="mb-1.5 block text-sm font-semibold text-navy">Status</label>
              <select id="edit-status" value={editStatus} onChange={(e) => setEditStatus(e.target.value as EnquiryStatus)} className={`${inputCls} w-full`}>
                {ENQUIRY_STATUSES.map((s) => (<option key={s} value={s}>{s}</option>))}
              </select>
            </div>
            <div>
              <label htmlFor="edit-notes" className="mb-1.5 block text-sm font-semibold text-navy">Internal notes (only visible to admins)</label>
              <textarea
                id="edit-notes"
                value={editNotes}
                onChange={(e) => setEditNotes(e.target.value)}
                rows={3}
                maxLength={2000}
                placeholder="Add a note for your team…"
                className={`${inputCls} w-full`}
              />
            </div>
          </div>
          {saveMessage && (
            <p role="status" className={`mt-3 text-sm font-medium ${saveMessage === "Saved." ? "text-teal-800" : "text-red-700"}`}>{saveMessage}</p>
          )}
          <button
            onClick={saveDetail}
            disabled={saving}
            className="mt-4 rounded-full bg-electric px-6 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-electric-dark disabled:opacity-60"
          >
            {saving ? "Saving…" : "Save changes"}
          </button>
        </div>
      )}
    </section>
  );
}
