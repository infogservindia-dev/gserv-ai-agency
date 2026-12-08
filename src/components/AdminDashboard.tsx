"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { BUSINESS_TYPES, SERVICE_OPTIONS } from "@/lib/data";
import {
  ENQUIRY_STATUSES,
  LEAD_STATUSES,
  APPOINTMENT_STATUSES,
  TICKET_STATUSES,
  type Enquiry,
  type EnquiryStatus,
  type Lead,
  type LeadStatus,
  type Appointment,
  type AppointmentStatus,
  type SupportTicket,
  type TicketStatus,
} from "@/lib/admin";

import { EmailTab, SocialTab, WorkflowsTab } from "@/components/AdminPhase3Tabs";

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

const LEAD_STATUS_STYLES: Record<LeadStatus, string> = {
  New: "bg-electric/10 text-electric",
  Contacted: "bg-amber-50 text-amber-700",
  Qualified: "bg-teal/10 text-teal-800",
  Converted: "bg-green-50 text-green-700",
  Lost: "bg-slate-100 text-slate-500",
};

const APPOINTMENT_STATUS_STYLES: Record<AppointmentStatus, string> = {
  Booked: "bg-teal/10 text-teal-800",
  Cancelled: "bg-red-50 text-red-700",
  Completed: "bg-green-50 text-green-700",
};

const TICKET_STATUS_STYLES: Record<TicketStatus, string> = {
  Open: "bg-electric/10 text-electric",
  Escalated: "bg-amber-50 text-amber-700",
  Resolved: "bg-teal/10 text-teal-800",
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
  const [tab, setTab] = useState<"overview" | "enquiries" | "leads" | "appointments" | "tickets" | "email" | "social" | "workflows">("overview");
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
          <h1 className="font-heading text-3xl font-bold text-navy">Admin dashboard</h1>
          <p className="mt-1 text-sm text-muted">
            Enquiries, leads, appointments and support tickets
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

      {/* Tabs */}
      <div className="mt-6 flex flex-wrap gap-2" role="tablist" aria-label="Admin sections">
        {(["overview", "enquiries", "leads", "appointments", "tickets", "email", "social", "workflows"] as const).map((t) => (
          <button
            key={t}
            type="button"
            role="tab"
            aria-selected={tab === t}
            onClick={() => setTab(t)}
            className={`rounded-full px-4 py-2 text-sm font-bold capitalize transition ${
              tab === t
                ? "bg-electric text-white shadow-sm"
                : "border border-slate-200 bg-white text-navy hover:border-electric hover:text-electric"
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {tab === "enquiries" && (
        <>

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
        </>
      )}
      {tab === "overview" && <OverviewTab />}
      {tab === "leads" && <LeadsTab />}
      {tab === "appointments" && <AppointmentsTab />}
      {tab === "tickets" && <TicketsTab />}
      {tab === "email" && <EmailTab />}
      {tab === "social" && <SocialTab />}
      {tab === "workflows" && <WorkflowsTab />}
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Overview — counts + honest integration status (Phase 2)             */
/* ------------------------------------------------------------------ */

type StatsResponse = {
  ok?: boolean;
  stats?: {
    enquiries: number;
    leads: number;
    appointmentsBooked: number;
    ticketsOpen: number;
    aiCallsTotal: number;
    aiCallsLast7Days: number;
    emailDrafts?: number;
    emailSent?: number;
    socialDrafts?: number;
    workflows?: number;
  };
  ai?: { configured: boolean; provider: string; mode: "live" | "demo" };
  db?: { configured: boolean };
  error?: string;
};

function OverviewTab() {
  const [data, setData] = useState<StatsResponse | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/admin/stats")
      .then((r) => r.json())
      .then((d: StatsResponse) => {
        if (d.ok) setData(d);
        else setError(d.error ?? "Could not load stats.");
      })
      .catch(() => setError("Could not load stats. Please check your connection and try again."));
  }, []);

  const s = data?.stats;
  const cards = [
    { label: "Enquiries", value: s?.enquiries ?? 0 },
    { label: "Leads", value: s?.leads ?? 0 },
    { label: "Live bookings", value: s?.appointmentsBooked ?? 0 },
    { label: "Open tickets", value: s?.ticketsOpen ?? 0 },
    { label: "AI calls (total)", value: s?.aiCallsTotal ?? 0 },
    { label: "AI calls (last 7 days)", value: s?.aiCallsLast7Days ?? 0 },
  ];
  // Phase 3 counts — only shown when the backend returns them.
  if (s?.emailDrafts !== undefined) cards.push({ label: "Email drafts", value: s.emailDrafts });
  if (s?.emailSent !== undefined) cards.push({ label: "Emails sent", value: s.emailSent });
  if (s?.socialDrafts !== undefined) cards.push({ label: "Social drafts", value: s.socialDrafts });
  if (s?.workflows !== undefined) cards.push({ label: "Workflows enabled", value: s.workflows });

  return (
    <div>
      <h2 className="mt-6 font-heading text-xl font-bold text-navy">Overview</h2>
      <p className="mt-1 text-sm text-muted">
        Everything saved for real, in one place. Sample data from the demo generators is fictional and never appears
        here.
      </p>
      {error && (
        <div role="alert" className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
          {error}
        </div>
      )}
      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
        {cards.map((c) => (
          <div key={c.label} className="rounded-2xl border border-slate-100 bg-white p-4 shadow-sm">
            <p className="font-heading text-2xl font-extrabold text-navy">{data ? c.value : "…"}</p>
            <p className="text-xs font-bold text-muted">{c.label}</p>
          </div>
        ))}
      </div>
      {data && (
        <div className="mt-6 rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
          <h3 className="font-heading text-base font-bold text-navy">Integration status</h3>
          <dl className="mt-3 space-y-2 text-sm">
            <div className="flex flex-wrap justify-between gap-2">
              <dt className="font-bold text-navy">AI</dt>
              <dd className="font-bold">
                {data.ai?.configured ? (
                  <span className="text-teal-700">● LIVE AI ({data.ai.provider})</span>
                ) : (
                  <span className="text-amber-700">NOT CONFIGURED — demo mode</span>
                )}
              </dd>
            </div>
            <div className="flex flex-wrap justify-between gap-2">
              <dt className="font-bold text-navy">Database</dt>
              <dd className="font-bold">
                {data.db?.configured ? (
                  <span className="text-teal-700">● CONNECTED</span>
                ) : (
                  <span className="text-amber-700">NOT CONFIGURED</span>
                )}
              </dd>
            </div>
          </dl>
          <p className="mt-3 text-xs leading-relaxed text-muted">
            Live now: WhatsApp AI chat, Customer Support AI, lead capture, appointment booking, support tickets.
            Still simulated on the Live Demo page: Social Media, Email and Workflow — nothing there is saved or sent.
          </p>
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Leads tab                                                           */
/* ------------------------------------------------------------------ */

function LeadsTab() {
  const router = useRouter();
  const [rows, setRows] = useState<Lead[]>([]);
  const [total, setTotal] = useState(0);
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [selected, setSelected] = useState<Lead | null>(null);
  const [editStatus, setEditStatus] = useState<LeadStatus>("New");
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState("");

  const pageSize = 20;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    const params = new URLSearchParams({ page: String(page), limit: String(pageSize) });
    if (status) params.set("status", status);
    try {
      const res = await fetch(`/api/admin/leads?${params}`);
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (res.status === 401) {
          router.push("/admin/login");
          return;
        }
        setError(data.error ?? "Could not load leads.");
        return;
      }
      setRows(data.leads ?? []);
      setTotal(data.total ?? 0);
    } catch {
      setError("Could not load leads. Please check your connection and try again.");
    } finally {
      setLoading(false);
    }
  }, [page, status, router]);

  useEffect(() => {
    load();
  }, [load]);

  function openDetail(lead: Lead) {
    setSelected(lead);
    setEditStatus(lead.status);
    setSaveMessage("");
  }

  async function saveDetail() {
    if (!selected) return;
    setSaving(true);
    setSaveMessage("");
    try {
      const res = await fetch(`/api/admin/leads/${selected.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: editStatus }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setSaveMessage(data.error ?? "Could not save the changes.");
        setSaving(false);
        return;
      }
      const updated = data.lead as Lead;
      setRows((rs) => rs.map((r) => (r.id === updated.id ? updated : r)));
      setSelected(updated);
      setSaveMessage("Saved.");
    } catch {
      setSaveMessage("Could not save the changes. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-heading text-xl font-bold text-navy">Leads</h2>
        <span className="text-sm text-muted">
          {total} {total === 1 ? "lead" : "leads"} in total
        </span>
      </div>
      <p className="mt-1 text-sm text-muted">
        Real leads captured from the Live Demo — Lead Generation tab. The sample leads from the demo generator are
        fictional and never appear here.
      </p>
      <div className="mt-4">
        <select
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(1);
          }}
          aria-label="Filter leads by status"
          className={inputCls}
        >
          <option value="">All statuses</option>
          {LEAD_STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </div>
      {error && (
        <div role="alert" className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
          {error}
        </div>
      )}
      <div className="mt-4 overflow-x-auto rounded-2xl border border-slate-100 bg-white shadow-sm">
        <table className="w-full min-w-[720px] text-left text-sm">
          <thead>
            <tr className="border-b border-slate-100 bg-mist/60 text-xs uppercase tracking-wide text-muted">
              <th className="px-4 py-3 font-semibold">Lead</th>
              <th className="px-4 py-3 font-semibold">Business</th>
              <th className="px-4 py-3 font-semibold">Service</th>
              <th className="px-4 py-3 font-semibold">Status</th>
              <th className="px-4 py-3 font-semibold">Received</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-muted">
                  Loading leads…
                </td>
              </tr>
            ) : rows.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-muted">
                  No leads yet.
                </td>
              </tr>
            ) : (
              rows.map((l) => (
                <tr
                  key={l.id}
                  onClick={() => openDetail(l)}
                  className="cursor-pointer border-b border-slate-50 transition last:border-0 hover:bg-mist/60"
                >
                  <td className="px-4 py-3">
                    <div className="font-semibold text-navy">{l.name}</div>
                    <div className="text-xs text-muted">{l.phone}</div>
                  </td>
                  <td className="px-4 py-3 text-ink">{l.business_name || "—"}</td>
                  <td className="px-4 py-3 text-ink">{l.interested_service || "—"}</td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-block rounded-full px-3 py-1 text-xs font-bold ${LEAD_STATUS_STYLES[l.status] ?? "bg-slate-100 text-slate-500"}`}
                    >
                      {l.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap text-muted">{formatDate(l.created_at)}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      <div className="mt-4 flex items-center justify-between text-sm text-muted">
        <span>
          Page {page} of {totalPages}
        </span>
        <div className="flex gap-2">
          <button
            disabled={page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="rounded-full border border-slate-200 bg-white px-4 py-2 font-semibold text-navy disabled:opacity-50"
          >
            Previous
          </button>
          <button
            disabled={page >= totalPages}
            onClick={() => setPage((p) => p + 1)}
            className="rounded-full border border-slate-200 bg-white px-4 py-2 font-semibold text-navy disabled:opacity-50"
          >
            Next
          </button>
        </div>
      </div>
      {selected && (
        <div className="mt-8 rounded-2xl border border-slate-100 bg-white p-6 shadow-sm" aria-label="Lead details">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <h3 className="font-heading text-xl font-bold text-navy">
              {selected.name} — {selected.business_name || "No business given"}
            </h3>
            <button onClick={() => setSelected(null)} className="text-sm font-semibold text-muted underline">
              Close
            </button>
          </div>
          <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
            <div>
              <dt className="font-semibold text-navy">Phone</dt>
              <dd className="text-ink">{selected.phone}</dd>
            </div>
            <div>
              <dt className="font-semibold text-navy">Service</dt>
              <dd className="text-ink">{selected.interested_service || "—"}</dd>
            </div>
            <div>
              <dt className="font-semibold text-navy">Source</dt>
              <dd className="text-ink">{selected.source}</dd>
            </div>
            <div>
              <dt className="font-semibold text-navy">Received</dt>
              <dd className="text-ink">{formatDate(selected.created_at)}</dd>
            </div>
          </dl>
          <div className="mt-5">
            <label htmlFor="lead-edit-status" className="mb-1.5 block text-sm font-semibold text-navy">
              Status
            </label>
            <select
              id="lead-edit-status"
              value={editStatus}
              onChange={(e) => setEditStatus(e.target.value as LeadStatus)}
              className={`${inputCls} w-full sm:w-64`}
            >
              {LEAD_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
          {saveMessage && (
            <p
              role="status"
              className={`mt-3 text-sm font-medium ${saveMessage === "Saved." ? "text-teal-800" : "text-red-700"}`}
            >
              {saveMessage}
            </p>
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
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Appointments tab                                                    */
/* ------------------------------------------------------------------ */

function AppointmentsTab() {
  const router = useRouter();
  const [rows, setRows] = useState<Appointment[]>([]);
  const [total, setTotal] = useState(0);
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [selected, setSelected] = useState<Appointment | null>(null);
  const [editStatus, setEditStatus] = useState<AppointmentStatus>("Booked");
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState("");

  const pageSize = 20;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    const params = new URLSearchParams({ page: String(page), limit: String(pageSize) });
    if (status) params.set("status", status);
    try {
      const res = await fetch(`/api/admin/appointments?${params}`);
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (res.status === 401) {
          router.push("/admin/login");
          return;
        }
        setError(data.error ?? "Could not load appointments.");
        return;
      }
      setRows(data.appointments ?? []);
      setTotal(data.total ?? 0);
    } catch {
      setError("Could not load appointments. Please check your connection and try again.");
    } finally {
      setLoading(false);
    }
  }, [page, status, router]);

  useEffect(() => {
    load();
  }, [load]);

  function openDetail(a: Appointment) {
    setSelected(a);
    setEditStatus(a.status);
    setSaveMessage("");
  }

  async function saveDetail() {
    if (!selected) return;
    setSaving(true);
    setSaveMessage("");
    try {
      const res = await fetch(`/api/admin/appointments/${selected.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: editStatus }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setSaveMessage(data.error ?? "Could not save the changes.");
        setSaving(false);
        return;
      }
      const updated = data.appointment as Appointment;
      setRows((rs) => rs.map((r) => (r.id === updated.id ? updated : r)));
      setSelected(updated);
      setSaveMessage("Saved.");
    } catch {
      setSaveMessage("Could not save the changes. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-heading text-xl font-bold text-navy">Appointments</h2>
        <span className="text-sm text-muted">
          {total} {total === 1 ? "appointment" : "appointments"} in total
        </span>
      </div>
      <p className="mt-1 text-sm text-muted">
        Real bookings from the Live Demo — Appointment Booking tab, each with its unique reference. Cancelled slots
        free up and can be booked again.
      </p>
      <div className="mt-4">
        <select
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(1);
          }}
          aria-label="Filter appointments by status"
          className={inputCls}
        >
          <option value="">All statuses</option>
          {APPOINTMENT_STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </div>
      {error && (
        <div role="alert" className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
          {error}
        </div>
      )}
      <div className="mt-4 overflow-x-auto rounded-2xl border border-slate-100 bg-white shadow-sm">
        <table className="w-full min-w-[720px] text-left text-sm">
          <thead>
            <tr className="border-b border-slate-100 bg-mist/60 text-xs uppercase tracking-wide text-muted">
              <th className="px-4 py-3 font-semibold">Reference</th>
              <th className="px-4 py-3 font-semibold">Customer</th>
              <th className="px-4 py-3 font-semibold">Service</th>
              <th className="px-4 py-3 font-semibold">When</th>
              <th className="px-4 py-3 font-semibold">Status</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-muted">
                  Loading appointments…
                </td>
              </tr>
            ) : rows.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-muted">
                  No appointments yet.
                </td>
              </tr>
            ) : (
              rows.map((a) => (
                <tr
                  key={a.id}
                  onClick={() => openDetail(a)}
                  className="cursor-pointer border-b border-slate-50 transition last:border-0 hover:bg-mist/60"
                >
                  <td className="px-4 py-3 font-semibold text-navy">{a.reference}</td>
                  <td className="px-4 py-3">
                    <div className="font-semibold text-navy">{a.name}</div>
                    <div className="text-xs text-muted">{a.email}</div>
                  </td>
                  <td className="px-4 py-3 text-ink">{a.service}</td>
                  <td className="px-4 py-3 whitespace-nowrap text-ink">
                    {a.slot_date} · {a.slot_time}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-block rounded-full px-3 py-1 text-xs font-bold ${APPOINTMENT_STATUS_STYLES[a.status] ?? "bg-slate-100 text-slate-500"}`}
                    >
                      {a.status}
                    </span>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      <div className="mt-4 flex items-center justify-between text-sm text-muted">
        <span>
          Page {page} of {totalPages}
        </span>
        <div className="flex gap-2">
          <button
            disabled={page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="rounded-full border border-slate-200 bg-white px-4 py-2 font-semibold text-navy disabled:opacity-50"
          >
            Previous
          </button>
          <button
            disabled={page >= totalPages}
            onClick={() => setPage((p) => p + 1)}
            className="rounded-full border border-slate-200 bg-white px-4 py-2 font-semibold text-navy disabled:opacity-50"
          >
            Next
          </button>
        </div>
      </div>
      {selected && (
        <div
          className="mt-8 rounded-2xl border border-slate-100 bg-white p-6 shadow-sm"
          aria-label="Appointment details"
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <h3 className="font-heading text-xl font-bold text-navy">
              {selected.reference} — {selected.name}
            </h3>
            <button onClick={() => setSelected(null)} className="text-sm font-semibold text-muted underline">
              Close
            </button>
          </div>
          <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
            <div>
              <dt className="font-semibold text-navy">Service</dt>
              <dd className="text-ink">{selected.service}</dd>
            </div>
            <div>
              <dt className="font-semibold text-navy">When</dt>
              <dd className="text-ink">
                {selected.slot_date} · {selected.slot_time}
              </dd>
            </div>
            <div>
              <dt className="font-semibold text-navy">Email</dt>
              <dd className="text-ink">{selected.email || "—"}</dd>
            </div>
            <div>
              <dt className="font-semibold text-navy">Phone</dt>
              <dd className="text-ink">{selected.phone || "—"}</dd>
            </div>
            <div>
              <dt className="font-semibold text-navy">Booked</dt>
              <dd className="text-ink">{formatDate(selected.created_at)}</dd>
            </div>
          </dl>
          <div className="mt-5">
            <label
              htmlFor="appointment-edit-status"
              className="mb-1.5 block text-sm font-semibold text-navy"
            >
              Status
            </label>
            <select
              id="appointment-edit-status"
              value={editStatus}
              onChange={(e) => setEditStatus(e.target.value as AppointmentStatus)}
              className={`${inputCls} w-full sm:w-64`}
            >
              {APPOINTMENT_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
          {saveMessage && (
            <p
              role="status"
              className={`mt-3 text-sm font-medium ${saveMessage === "Saved." ? "text-teal-800" : "text-red-700"}`}
            >
              {saveMessage}
            </p>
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
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Tickets tab                                                         */
/* ------------------------------------------------------------------ */

function TicketsTab() {
  const router = useRouter();
  const [rows, setRows] = useState<SupportTicket[]>([]);
  const [total, setTotal] = useState(0);
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [selected, setSelected] = useState<SupportTicket | null>(null);
  const [editStatus, setEditStatus] = useState<TicketStatus>("Open");
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState("");

  const pageSize = 20;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    const params = new URLSearchParams({ page: String(page), limit: String(pageSize) });
    if (status) params.set("status", status);
    try {
      const res = await fetch(`/api/admin/tickets?${params}`);
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (res.status === 401) {
          router.push("/admin/login");
          return;
        }
        setError(data.error ?? "Could not load tickets.");
        return;
      }
      setRows(data.tickets ?? []);
      setTotal(data.total ?? 0);
    } catch {
      setError("Could not load tickets. Please check your connection and try again.");
    } finally {
      setLoading(false);
    }
  }, [page, status, router]);

  useEffect(() => {
    load();
  }, [load]);

  function openDetail(t: SupportTicket) {
    setSelected(t);
    setEditStatus(t.status);
    setSaveMessage("");
  }

  async function saveDetail() {
    if (!selected) return;
    setSaving(true);
    setSaveMessage("");
    try {
      const res = await fetch(`/api/admin/tickets/${selected.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: editStatus }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setSaveMessage(data.error ?? "Could not save the changes.");
        setSaving(false);
        return;
      }
      const updated = data.ticket as SupportTicket;
      setRows((rs) => rs.map((r) => (r.id === updated.id ? updated : r)));
      setSelected(updated);
      setSaveMessage("Saved.");
    } catch {
      setSaveMessage("Could not save the changes. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-heading text-xl font-bold text-navy">Support tickets</h2>
        <span className="text-sm text-muted">
          {total} {total === 1 ? "ticket" : "tickets"} in total
        </span>
      </div>
      <p className="mt-1 text-sm text-muted">
        Real tickets raised from the Live Demo — Customer Support tab. Demo tickets are never stored and never appear
        here.
      </p>
      <div className="mt-4">
        <select
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(1);
          }}
          aria-label="Filter tickets by status"
          className={inputCls}
        >
          <option value="">All statuses</option>
          {TICKET_STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </div>
      {error && (
        <div role="alert" className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
          {error}
        </div>
      )}
      <div className="mt-4 overflow-x-auto rounded-2xl border border-slate-100 bg-white shadow-sm">
        <table className="w-full min-w-[720px] text-left text-sm">
          <thead>
            <tr className="border-b border-slate-100 bg-mist/60 text-xs uppercase tracking-wide text-muted">
              <th className="px-4 py-3 font-semibold">Issue</th>
              <th className="px-4 py-3 font-semibold">Customer</th>
              <th className="px-4 py-3 font-semibold">Status</th>
              <th className="px-4 py-3 font-semibold">Received</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={4} className="px-4 py-8 text-center text-muted">
                  Loading tickets…
                </td>
              </tr>
            ) : rows.length === 0 ? (
              <tr>
                <td colSpan={4} className="px-4 py-8 text-center text-muted">
                  No tickets yet.
                </td>
              </tr>
            ) : (
              rows.map((t) => (
                <tr
                  key={t.id}
                  onClick={() => openDetail(t)}
                  className="cursor-pointer border-b border-slate-50 transition last:border-0 hover:bg-mist/60"
                >
                  <td className="px-4 py-3 text-ink">{t.issue}</td>
                  <td className="px-4 py-3">
                    <div className="font-semibold text-navy">{t.customer_name || "—"}</div>
                    <div className="text-xs text-muted">{t.customer_email || ""}</div>
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-block rounded-full px-3 py-1 text-xs font-bold ${TICKET_STATUS_STYLES[t.status] ?? "bg-slate-100 text-slate-500"}`}
                    >
                      {t.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap text-muted">{formatDate(t.created_at)}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      <div className="mt-4 flex items-center justify-between text-sm text-muted">
        <span>
          Page {page} of {totalPages}
        </span>
        <div className="flex gap-2">
          <button
            disabled={page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="rounded-full border border-slate-200 bg-white px-4 py-2 font-semibold text-navy disabled:opacity-50"
          >
            Previous
          </button>
          <button
            disabled={page >= totalPages}
            onClick={() => setPage((p) => p + 1)}
            className="rounded-full border border-slate-200 bg-white px-4 py-2 font-semibold text-navy disabled:opacity-50"
          >
            Next
          </button>
        </div>
      </div>
      {selected && (
        <div className="mt-8 rounded-2xl border border-slate-100 bg-white p-6 shadow-sm" aria-label="Ticket details">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <h3 className="font-heading text-xl font-bold text-navy">Ticket — {selected.issue}</h3>
            <button onClick={() => setSelected(null)} className="text-sm font-semibold text-muted underline">
              Close
            </button>
          </div>
          <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
            <div>
              <dt className="font-semibold text-navy">Customer</dt>
              <dd className="text-ink">{selected.customer_name || "—"}</dd>
            </div>
            <div>
              <dt className="font-semibold text-navy">Email</dt>
              <dd className="text-ink">{selected.customer_email || "—"}</dd>
            </div>
            <div>
              <dt className="font-semibold text-navy">Received</dt>
              <dd className="text-ink">{formatDate(selected.created_at)}</dd>
            </div>
            <div>
              <dt className="font-semibold text-navy">Ticket ID</dt>
              <dd className="text-ink">{selected.id}</dd>
            </div>
          </dl>
          <div className="mt-5">
            <label htmlFor="ticket-edit-status" className="mb-1.5 block text-sm font-semibold text-navy">
              Status
            </label>
            <select
              id="ticket-edit-status"
              value={editStatus}
              onChange={(e) => setEditStatus(e.target.value as TicketStatus)}
              className={`${inputCls} w-full sm:w-64`}
            >
              {TICKET_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
          {saveMessage && (
            <p
              role="status"
              className={`mt-3 text-sm font-medium ${saveMessage === "Saved." ? "text-teal-800" : "text-red-700"}`}
            >
              {saveMessage}
            </p>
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
    </div>
  );
}

