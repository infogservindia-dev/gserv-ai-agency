"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  EMAIL_DRAFT_STATUSES,
  SOCIAL_PLATFORMS,
  SOCIAL_DRAFT_STATUSES,
  WORKFLOW_TRIGGERS,
  WORKFLOW_ACTIONS,
  type EmailDraft,
  type EmailDraftStatus,
  type SocialDraft,
  type SocialDraftStatus,
  type SocialPlatform,
  type WorkflowAction,
  type WorkflowRule,
  type WorkflowRun,
  type WorkflowTrigger,
} from "@/lib/admin";

/* ------------------------------------------------------------------ */
/* Phase 3 tab components — moved verbatim from AdminDashboard.tsx.    */
/* Phase 3 types/constants come from @/lib/admin; the two tiny shared  */
/* helpers below (inputCls, formatDate) are local copies of the ones   */
/* in AdminDashboard.tsx, kept separate to avoid a circular import.    */
/* ------------------------------------------------------------------ */

export const WORKFLOW_TRIGGER_LABELS: Record<WorkflowTrigger, string> = {
  new_lead: "New lead",
  new_booking: "New booking",
  new_enquiry: "New enquiry",
};

export const WORKFLOW_ACTION_LABELS: Record<WorkflowAction, string> = {
  create_email_draft: "Create an email draft",
  mark_lead_contacted: "Mark lead as Contacted",
};

const inputCls =
  "rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-ink outline-none transition placeholder:text-slate-400 focus:border-electric focus:ring-2 focus:ring-electric/20";

const EMAIL_DRAFT_STATUS_STYLES: Record<EmailDraftStatus, string> = {
  Draft: "bg-slate-100 text-slate-500",
  Approved: "bg-teal/10 text-teal-800",
  Sent: "bg-green-50 text-green-700",
  Failed: "bg-red-50 text-red-700",
};

const SOCIAL_DRAFT_STATUS_STYLES: Record<SocialDraftStatus, string> = {
  Draft: "bg-slate-100 text-slate-500",
  Scheduled: "bg-electric/10 text-electric",
  Posted: "bg-green-50 text-green-700",
  Deleted: "bg-red-50 text-red-700",
};

const WORKFLOW_RUN_STATUS_STYLES: Record<WorkflowRun["status"], string> = {
  Success: "bg-green-50 text-green-700",
  Failed: "bg-red-50 text-red-700",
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

/* ------------------------------------------------------------------ */
/* Email tab (Phase 3)                                                 */
/* ------------------------------------------------------------------ */

export function EmailTab() {
  const router = useRouter();
  const [rows, setRows] = useState<EmailDraft[]>([]);
  const [total, setTotal] = useState(0);
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [selected, setSelected] = useState<EmailDraft | null>(null);
  const [editSubject, setEditSubject] = useState("");
  const [editBody, setEditBody] = useState("");
  const [sendTo, setSendTo] = useState("");
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [sendMessage, setSendMessage] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [topic, setTopic] = useState("");
  const [audience, setAudience] = useState("");
  const [generating, setGenerating] = useState(false);
  const [generateMessage, setGenerateMessage] = useState("");

  const pageSize = 20;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    const params = new URLSearchParams({ page: String(page), limit: String(pageSize) });
    if (status) params.set("status", status);
    try {
      const res = await fetch(`/api/admin/email-drafts?${params}`);
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (res.status === 401) {
          router.push("/admin/login");
          return;
        }
        setError(data.error ?? "Could not load email drafts.");
        return;
      }
      setRows(data.emailDrafts ?? data.email_drafts ?? data.drafts ?? []);
      setTotal(data.total ?? 0);
    } catch {
      setError("Could not load email drafts. Please check your connection and try again.");
    } finally {
      setLoading(false);
    }
  }, [page, status, router]);

  useEffect(() => {
    load();
  }, [load]);

  function openDetail(d: EmailDraft) {
    setSelected(d);
    setEditSubject(d.subject);
    setEditBody(d.body);
    setSendTo(d.sent_to ?? "");
    setSaveMessage("");
    setSendMessage("");
  }

  async function generateDraft() {
    if (!topic.trim()) {
      setGenerateMessage("Enter a topic first.");
      return;
    }
    setGenerating(true);
    setGenerateMessage("");
    try {
      const res = await fetch("/api/admin/email-drafts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ topic: topic.trim(), audience: audience.trim() }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (res.status === 401) {
          router.push("/admin/login");
          return;
        }
        setGenerateMessage(data.error ?? "Could not generate a draft.");
        return;
      }
      const draft = (data.draft ?? data.emailDraft ?? data.email_draft) as EmailDraft | undefined;
      if (!draft) {
        setGenerateMessage("Draft created, but the response did not include it. Reload the list to see it.");
        load();
        return;
      }
      setRows((rs) => [draft, ...rs]);
      setTotal((t) => t + 1);
      openDetail(draft);
      setGenerateMessage("Draft generated.");
    } catch {
      setGenerateMessage("Could not generate a draft. Please try again.");
    } finally {
      setGenerating(false);
    }
  }

  async function saveDetail() {
    if (!selected) return;
    setSaving(true);
    setSaveMessage("");
    try {
      const res = await fetch(`/api/admin/email-drafts/${selected.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ subject: editSubject, body: editBody }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setSaveMessage(data.error ?? "Could not save the changes.");
        setSaving(false);
        return;
      }
      const updated = (data.draft ?? data.emailDraft ?? data.email_draft) as EmailDraft;
      setRows((rs) => rs.map((r) => (r.id === updated.id ? updated : r)));
      setSelected(updated);
      setSaveMessage("Saved.");
    } catch {
      setSaveMessage("Could not save the changes. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  async function approveDraft() {
    if (!selected) return;
    setSaving(true);
    setSaveMessage("");
    try {
      const res = await fetch(`/api/admin/email-drafts/${selected.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "Approved" }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setSaveMessage(data.error ?? "Could not approve the draft.");
        setSaving(false);
        return;
      }
      const updated = (data.draft ?? data.emailDraft ?? data.email_draft) as EmailDraft;
      setRows((rs) => rs.map((r) => (r.id === updated.id ? updated : r)));
      setSelected(updated);
      setSaveMessage("Approved. You can now send it.");
    } catch {
      setSaveMessage("Could not approve the draft. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  async function sendDraft() {
    if (!selected) return;
    if (selected.status !== "Approved" && selected.status !== "Sent") {
      setSendMessage("Approve the draft before sending it.");
      return;
    }
    if (!sendTo.trim()) {
      setSendMessage("Enter the email address to send to.");
      return;
    }
    setSending(true);
    setSendMessage("");
    try {
      const res = await fetch(`/api/admin/email-drafts/${selected.id}/send`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ approved: true, to: sendTo.trim() }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setSendMessage(data.error ?? "Could not send the email.");
        setSending(false);
        return;
      }
      const updated = (data.draft ?? data.emailDraft ?? data.email_draft) as EmailDraft | undefined;
      if (updated) {
        setRows((rs) => rs.map((r) => (r.id === updated.id ? updated : r)));
        setSelected(updated);
      }
      setSendMessage(`Sent to ${sendTo.trim()}.`);
    } catch {
      setSendMessage("Could not send the email. Please try again.");
    } finally {
      setSending(false);
    }
  }

  async function deleteDraft() {
    if (!selected) return;
    setDeleting(true);
    setSaveMessage("");
    try {
      const res = await fetch(`/api/admin/email-drafts/${selected.id}`, { method: "DELETE" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setSaveMessage(data.error ?? "Could not delete the draft.");
        setDeleting(false);
        return;
      }
      setRows((rs) => rs.filter((r) => r.id !== selected.id));
      setTotal((t) => Math.max(0, t - 1));
      setSelected(null);
    } catch {
      setSaveMessage("Could not delete the draft. Please try again.");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div>
      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-heading text-xl font-bold text-navy">Email drafts</h2>
        <span className="text-sm text-muted">
          {total} {total === 1 ? "draft" : "drafts"} in total
        </span>
      </div>
      <p className="mt-1 text-sm text-muted">
        AI-generated email drafts, reviewed here before anything goes out. Nothing is sent until you approve it here.
      </p>

      {/* New draft */}
      <div className="mt-4 grid gap-3 rounded-2xl bg-mist p-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
        <div>
          <label htmlFor="email-topic" className="mb-1.5 block text-sm font-semibold text-navy">
            Topic
          </label>
          <input
            id="email-topic"
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            placeholder="e.g. New coaching batch starting in January"
            className={`${inputCls} w-full`}
          />
        </div>
        <div>
          <label htmlFor="email-audience" className="mb-1.5 block text-sm font-semibold text-navy">
            Audience
          </label>
          <input
            id="email-audience"
            value={audience}
            onChange={(e) => setAudience(e.target.value)}
            placeholder="e.g. Parents of Class 10 students"
            className={`${inputCls} w-full`}
          />
        </div>
        <button
          onClick={generateDraft}
          disabled={generating}
          className="rounded-full bg-electric px-6 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-electric-dark disabled:opacity-60"
        >
          {generating ? "Generating…" : "Generate draft with AI"}
        </button>
      </div>
      {generateMessage && (
        <p
          role="status"
          className={`mt-3 text-sm font-medium ${generateMessage === "Draft generated." ? "text-teal-800" : "text-red-700"}`}
        >
          {generateMessage}
        </p>
      )}

      <div className="mt-4">
        <select
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(1);
          }}
          aria-label="Filter email drafts by status"
          className={inputCls}
        >
          <option value="">All statuses</option>
          {EMAIL_DRAFT_STATUSES.map((s) => (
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
              <th className="px-4 py-3 font-semibold">Subject</th>
              <th className="px-4 py-3 font-semibold">Audience</th>
              <th className="px-4 py-3 font-semibold">Status</th>
              <th className="px-4 py-3 font-semibold">Created</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={4} className="px-4 py-8 text-center text-muted">
                  Loading email drafts…
                </td>
              </tr>
            ) : rows.length === 0 ? (
              <tr>
                <td colSpan={4} className="px-4 py-8 text-center text-muted">
                  No email drafts yet.
                </td>
              </tr>
            ) : (
              rows.map((d) => (
                <tr
                  key={d.id}
                  onClick={() => openDetail(d)}
                  className="cursor-pointer border-b border-slate-50 transition last:border-0 hover:bg-mist/60"
                >
                  <td className="px-4 py-3">
                    <div className="font-semibold text-navy">{d.subject || "—"}</div>
                    <div className="text-xs text-muted">{d.topic || ""}</div>
                  </td>
                  <td className="px-4 py-3 text-ink">{d.audience || "—"}</td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-block rounded-full px-3 py-1 text-xs font-bold ${EMAIL_DRAFT_STATUS_STYLES[d.status] ?? "bg-slate-100 text-slate-500"}`}
                    >
                      {d.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap text-muted">{formatDate(d.created_at)}</td>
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
        <div className="mt-8 rounded-2xl border border-slate-100 bg-white p-6 shadow-sm" aria-label="Email draft details">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <h3 className="font-heading text-xl font-bold text-navy">{selected.subject || "Untitled draft"}</h3>
            <button onClick={() => setSelected(null)} className="text-sm font-semibold text-muted underline">
              Close
            </button>
          </div>
          <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
            <div>
              <dt className="font-semibold text-navy">Topic</dt>
              <dd className="text-ink">{selected.topic || "—"}</dd>
            </div>
            <div>
              <dt className="font-semibold text-navy">Audience</dt>
              <dd className="text-ink">{selected.audience || "—"}</dd>
            </div>
            <div>
              <dt className="font-semibold text-navy">Status</dt>
              <dd>
                <span
                  className={`inline-block rounded-full px-3 py-1 text-xs font-bold ${EMAIL_DRAFT_STATUS_STYLES[selected.status] ?? "bg-slate-100 text-slate-500"}`}
                >
                  {selected.status}
                </span>
              </dd>
            </div>
            <div>
              <dt className="font-semibold text-navy">Created</dt>
              <dd className="text-ink">{formatDate(selected.created_at)}</dd>
            </div>
            {selected.sent_to && (
              <div>
                <dt className="font-semibold text-navy">Sent to</dt>
                <dd className="text-ink">{selected.sent_to}</dd>
              </div>
            )}
            {selected.resend_id && (
              <div>
                <dt className="font-semibold text-navy">Resend ID</dt>
                <dd className="text-ink">{selected.resend_id}</dd>
              </div>
            )}
          </dl>
          {selected.error && (
            <div role="alert" className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
              Send failed: {selected.error}
            </div>
          )}
          <div className="mt-5">
            <label htmlFor="email-edit-subject" className="mb-1.5 block text-sm font-semibold text-navy">
              Subject
            </label>
            <input
              id="email-edit-subject"
              value={editSubject}
              onChange={(e) => setEditSubject(e.target.value)}
              className={`${inputCls} w-full`}
            />
          </div>
          <div className="mt-4">
            <label htmlFor="email-edit-body" className="mb-1.5 block text-sm font-semibold text-navy">
              Body
            </label>
            <textarea
              id="email-edit-body"
              value={editBody}
              onChange={(e) => setEditBody(e.target.value)}
              rows={8}
              className={`${inputCls} w-full`}
            />
          </div>
          {saveMessage && (
            <p
              role="status"
              className={`mt-3 text-sm font-medium ${saveMessage === "Saved." || saveMessage.startsWith("Approved.") ? "text-teal-800" : "text-red-700"}`}
            >
              {saveMessage}
            </p>
          )}
          <div className="mt-4 flex flex-wrap gap-2">
            <button
              onClick={saveDetail}
              disabled={saving}
              className="rounded-full bg-electric px-6 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-electric-dark disabled:opacity-60"
            >
              {saving ? "Saving…" : "Save changes"}
            </button>
            {selected.status === "Draft" && (
              <button
                onClick={approveDraft}
                disabled={saving}
                className="rounded-full bg-teal px-6 py-3 text-sm font-bold text-white shadow-sm transition hover:opacity-90 disabled:opacity-60"
              >
                Approve
              </button>
            )}
            {selected.status === "Draft" && (
              <button
                onClick={deleteDraft}
                disabled={deleting}
                className="rounded-full border border-red-200 bg-white px-6 py-3 text-sm font-bold text-red-700 transition hover:border-red-400 disabled:opacity-60"
              >
                {deleting ? "Deleting…" : "Delete draft"}
              </button>
            )}
          </div>

          {/* Send — only after approval */}
          <div className="mt-6 rounded-2xl bg-mist p-4">
            <h4 className="font-heading text-base font-bold text-navy">Send this email</h4>
            <p className="mt-1 text-sm text-muted">
              Nothing is sent until you approve it here. Sending works only after approval.
            </p>
            <div className="mt-3 flex flex-wrap gap-3">
              <input
                value={sendTo}
                onChange={(e) => setSendTo(e.target.value)}
                placeholder="Recipient email address"
                aria-label="Recipient email address"
                type="email"
                className={`${inputCls} min-w-0 flex-1`}
              />
              <button
                onClick={sendDraft}
                disabled={sending || (selected.status !== "Approved" && selected.status !== "Sent")}
                className="rounded-full bg-navy px-6 py-3 text-sm font-bold text-white shadow-sm transition hover:opacity-90 disabled:opacity-60"
              >
                {sending ? "Sending…" : "Send"}
              </button>
            </div>
            {selected.status !== "Approved" && selected.status !== "Sent" && (
              <p className="mt-2 text-xs font-medium text-amber-700">
                Approve this draft first — the Send button stays off until then.
              </p>
            )}
            {sendMessage && (
              <p
                role="status"
                className={`mt-3 text-sm font-medium ${sendMessage.startsWith("Sent to") ? "text-teal-800" : "text-red-700"}`}
              >
                {sendMessage}
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Social tab (Phase 3) — content calendar, drafts only                */
/* ------------------------------------------------------------------ */

function normalizeSocialDraft(d: SocialDraft): SocialDraft {
  return {
    ...d,
    hashtags: Array.isArray(d.hashtags) ? (d.hashtags as unknown as string[]).join(" ") : (d.hashtags ?? ""),
  };
}

export function SocialTab() {
  const router = useRouter();
  const [rows, setRows] = useState<SocialDraft[]>([]);
  const [total, setTotal] = useState(0);
  const [platform, setPlatform] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [selected, setSelected] = useState<SocialDraft | null>(null);
  const [editCaption, setEditCaption] = useState("");
  const [editHashtags, setEditHashtags] = useState("");
  const [editDate, setEditDate] = useState("");
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [newPlatform, setNewPlatform] = useState<SocialPlatform>("Instagram");
  const [topic, setTopic] = useState("");
  const [generating, setGenerating] = useState(false);
  const [generateMessage, setGenerateMessage] = useState("");

  const pageSize = 20;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  // Content calendar view: earliest scheduled date first, unscheduled last.
  const sortedRows = [...rows].sort((a, b) => {
    if (!a.scheduled_date && !b.scheduled_date) return 0;
    if (!a.scheduled_date) return 1;
    if (!b.scheduled_date) return -1;
    return a.scheduled_date.localeCompare(b.scheduled_date);
  });

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    const params = new URLSearchParams({ page: String(page), limit: String(pageSize) });
    if (platform) params.set("platform", platform);
    if (status) params.set("status", status);
    try {
      const res = await fetch(`/api/admin/social-drafts?${params}`);
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (res.status === 401) {
          router.push("/admin/login");
          return;
        }
        setError(data.error ?? "Could not load social drafts.");
        return;
      }
      const list = (data.socialDrafts ?? data.social_drafts ?? data.drafts ?? []) as SocialDraft[];
      setRows(list.map(normalizeSocialDraft));
      setTotal(data.total ?? 0);
    } catch {
      setError("Could not load social drafts. Please check your connection and try again.");
    } finally {
      setLoading(false);
    }
  }, [page, platform, status, router]);

  useEffect(() => {
    load();
  }, [load]);

  function openDetail(d: SocialDraft) {
    setSelected(d);
    setEditCaption(d.caption);
    setEditHashtags(d.hashtags ?? "");
    setEditDate(d.scheduled_date ? d.scheduled_date.slice(0, 10) : "");
    setSaveMessage("");
  }

  async function generateDraft() {
    if (!topic.trim()) {
      setGenerateMessage("Enter a topic first.");
      return;
    }
    setGenerating(true);
    setGenerateMessage("");
    try {
      const res = await fetch("/api/admin/social-drafts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ platform: newPlatform, topic: topic.trim() }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (res.status === 401) {
          router.push("/admin/login");
          return;
        }
        setGenerateMessage(data.error ?? "Could not generate a caption.");
        return;
      }
      const draft = (data.draft ?? data.socialDraft ?? data.social_draft) as SocialDraft | undefined;
      if (!draft) {
        setGenerateMessage("Draft created, but the response did not include it. Reload the list to see it.");
        load();
        return;
      }
      const normalized = normalizeSocialDraft(draft);
      setRows((rs) => [normalized, ...rs]);
      setTotal((t) => t + 1);
      openDetail(normalized);
      setGenerateMessage("Caption generated.");
    } catch {
      setGenerateMessage("Could not generate a caption. Please try again.");
    } finally {
      setGenerating(false);
    }
  }

  async function patchDetail(patch: Partial<SocialDraft>, okMessage: string) {
    if (!selected) return;
    setSaving(true);
    setSaveMessage("");
    try {
      const res = await fetch(`/api/admin/social-drafts/${selected.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setSaveMessage(data.error ?? "Could not save the changes.");
        setSaving(false);
        return;
      }
      const updated = normalizeSocialDraft(
        (data.draft ?? data.socialDraft ?? data.social_draft) as SocialDraft,
      );
      setRows((rs) => rs.map((r) => (r.id === updated.id ? updated : r)));
      setSelected(updated);
      setEditCaption(updated.caption);
      setEditHashtags(updated.hashtags ?? "");
      setEditDate(updated.scheduled_date ? updated.scheduled_date.slice(0, 10) : "");
      setSaveMessage(okMessage);
    } catch {
      setSaveMessage("Could not save the changes. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  async function saveDetail() {
    await patchDetail(
      { caption: editCaption, hashtags: editHashtags, scheduled_date: editDate || null },
      "Saved.",
    );
  }

  async function scheduleDraft() {
    if (!selected) return;
    if (!editDate) {
      setSaveMessage("Pick a scheduled date first.");
      return;
    }
    await patchDetail(
      { caption: editCaption, hashtags: editHashtags, scheduled_date: editDate, status: "Scheduled" },
      "Scheduled.",
    );
  }

  async function unscheduleDraft() {
    await patchDetail({ status: "Draft" }, "Moved back to Draft.");
  }

  async function deleteDraft() {
    if (!selected) return;
    setDeleting(true);
    setSaveMessage("");
    try {
      const res = await fetch(`/api/admin/social-drafts/${selected.id}`, { method: "DELETE" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setSaveMessage(data.error ?? "Could not delete the draft.");
        setDeleting(false);
        return;
      }
      // Deleting a social draft marks it Deleted, it is not removed.
      const updated = (data.draft ?? data.socialDraft ?? data.social_draft) as SocialDraft | undefined;
      if (updated) {
        const normalized = normalizeSocialDraft(updated);
        setRows((rs) => rs.map((r) => (r.id === normalized.id ? normalized : r)));
        setSelected(normalized);
      } else {
        setRows((rs) =>
          rs.map((r) => (r.id === selected.id ? { ...r, status: "Deleted" as SocialDraftStatus } : r)),
        );
        setSelected((s) => (s ? { ...s, status: "Deleted" as SocialDraftStatus } : s));
      }
      setSaveMessage("Marked as Deleted.");
    } catch {
      setSaveMessage("Could not delete the draft. Please try again.");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div>
      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-heading text-xl font-bold text-navy">Social drafts</h2>
        <span className="text-sm text-muted">
          {total} {total === 1 ? "draft" : "drafts"} in total
        </span>
      </div>
      <p className="mt-1 text-sm text-muted">
        Content calendar — drafts sorted by scheduled date. Drafts only — nothing is ever posted to any platform
        from here.
      </p>

      {/* New draft */}
      <div className="mt-4 grid gap-3 rounded-2xl bg-mist p-4 sm:grid-cols-[180px_1fr_auto] sm:items-end">
        <div>
          <label htmlFor="social-platform" className="mb-1.5 block text-sm font-semibold text-navy">
            Platform
          </label>
          <select
            id="social-platform"
            value={newPlatform}
            onChange={(e) => setNewPlatform(e.target.value as SocialPlatform)}
            className={`${inputCls} w-full`}
          >
            {SOCIAL_PLATFORMS.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="social-topic" className="mb-1.5 block text-sm font-semibold text-navy">
            Topic
          </label>
          <input
            id="social-topic"
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            placeholder="e.g. Free demo class this weekend"
            className={`${inputCls} w-full`}
          />
        </div>
        <button
          onClick={generateDraft}
          disabled={generating}
          className="rounded-full bg-electric px-6 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-electric-dark disabled:opacity-60"
        >
          {generating ? "Generating…" : "Generate caption with AI"}
        </button>
      </div>
      {generateMessage && (
        <p
          role="status"
          className={`mt-3 text-sm font-medium ${generateMessage === "Caption generated." ? "text-teal-800" : "text-red-700"}`}
        >
          {generateMessage}
        </p>
      )}

      <div className="mt-4 flex flex-wrap gap-3">
        <select
          value={platform}
          onChange={(e) => {
            setPlatform(e.target.value);
            setPage(1);
          }}
          aria-label="Filter social drafts by platform"
          className={inputCls}
        >
          <option value="">All platforms</option>
          {SOCIAL_PLATFORMS.map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
        </select>
        <select
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(1);
          }}
          aria-label="Filter social drafts by status"
          className={inputCls}
        >
          <option value="">All statuses</option>
          {SOCIAL_DRAFT_STATUSES.map((s) => (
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
              <th className="px-4 py-3 font-semibold">Caption</th>
              <th className="px-4 py-3 font-semibold">Platform</th>
              <th className="px-4 py-3 font-semibold">Scheduled</th>
              <th className="px-4 py-3 font-semibold">Status</th>
              <th className="px-4 py-3 font-semibold">Created</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-muted">
                  Loading social drafts…
                </td>
              </tr>
            ) : sortedRows.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-muted">
                  No social drafts yet.
                </td>
              </tr>
            ) : (
              sortedRows.map((d) => (
                <tr
                  key={d.id}
                  onClick={() => openDetail(d)}
                  className="cursor-pointer border-b border-slate-50 transition last:border-0 hover:bg-mist/60"
                >
                  <td className="max-w-xs px-4 py-3">
                    <div className="truncate font-semibold text-navy">{d.caption || "—"}</div>
                    <div className="truncate text-xs text-muted">{d.hashtags || ""}</div>
                  </td>
                  <td className="px-4 py-3 text-ink">{d.platform}</td>
                  <td className="px-4 py-3 whitespace-nowrap text-ink">
                    {d.scheduled_date ? d.scheduled_date.slice(0, 10) : "Not scheduled"}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-block rounded-full px-3 py-1 text-xs font-bold ${SOCIAL_DRAFT_STATUS_STYLES[d.status] ?? "bg-slate-100 text-slate-500"}`}
                    >
                      {d.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap text-muted">{formatDate(d.created_at)}</td>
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
        <div className="mt-8 rounded-2xl border border-slate-100 bg-white p-6 shadow-sm" aria-label="Social draft details">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <h3 className="font-heading text-xl font-bold text-navy">
              {selected.platform} draft — {selected.status}
            </h3>
            <button onClick={() => setSelected(null)} className="text-sm font-semibold text-muted underline">
              Close
            </button>
          </div>
          <p className="mt-1 text-sm text-muted">
            Drafts only — nothing is ever posted to any platform from here.
          </p>
          <div className="mt-5">
            <label htmlFor="social-edit-caption" className="mb-1.5 block text-sm font-semibold text-navy">
              Caption
            </label>
            <textarea
              id="social-edit-caption"
              value={editCaption}
              onChange={(e) => setEditCaption(e.target.value)}
              rows={5}
              className={`${inputCls} w-full`}
            />
          </div>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="social-edit-hashtags" className="mb-1.5 block text-sm font-semibold text-navy">
                Hashtags
              </label>
              <input
                id="social-edit-hashtags"
                value={editHashtags}
                onChange={(e) => setEditHashtags(e.target.value)}
                placeholder="#coaching #admissions"
                className={`${inputCls} w-full`}
              />
            </div>
            <div>
              <label htmlFor="social-edit-date" className="mb-1.5 block text-sm font-semibold text-navy">
                Scheduled date
              </label>
              <input
                id="social-edit-date"
                type="date"
                value={editDate}
                onChange={(e) => setEditDate(e.target.value)}
                className={`${inputCls} w-full`}
              />
            </div>
          </div>
          {saveMessage && (
            <p
              role="status"
              className={`mt-3 text-sm font-medium ${saveMessage === "Saved." || saveMessage === "Scheduled." || saveMessage === "Moved back to Draft." || saveMessage === "Marked as Deleted." ? "text-teal-800" : "text-red-700"}`}
            >
              {saveMessage}
            </p>
          )}
          <div className="mt-4 flex flex-wrap gap-2">
            <button
              onClick={saveDetail}
              disabled={saving}
              className="rounded-full bg-electric px-6 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-electric-dark disabled:opacity-60"
            >
              {saving ? "Saving…" : "Save changes"}
            </button>
            {selected.status === "Draft" && (
              <button
                onClick={scheduleDraft}
                disabled={saving}
                className="rounded-full bg-teal px-6 py-3 text-sm font-bold text-white shadow-sm transition hover:opacity-90 disabled:opacity-60"
              >
                Schedule
              </button>
            )}
            {selected.status === "Scheduled" && (
              <button
                onClick={unscheduleDraft}
                disabled={saving}
                className="rounded-full border border-slate-200 bg-white px-6 py-3 text-sm font-bold text-navy transition hover:border-electric hover:text-electric disabled:opacity-60"
              >
                Move back to Draft
              </button>
            )}
            {selected.status !== "Deleted" && (
              <button
                onClick={deleteDraft}
                disabled={deleting}
                className="rounded-full border border-red-200 bg-white px-6 py-3 text-sm font-bold text-red-700 transition hover:border-red-400 disabled:opacity-60"
              >
                {deleting ? "Deleting…" : "Delete"}
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Workflows tab (Phase 3) — rules + run history                       */
/* ------------------------------------------------------------------ */

export function WorkflowsTab() {
  const router = useRouter();
  const [rules, setRules] = useState<WorkflowRule[]>([]);
  const [rulesLoading, setRulesLoading] = useState(false);
  const [rulesError, setRulesError] = useState("");
  const [ruleMessage, setRuleMessage] = useState("");
  const [ruleName, setRuleName] = useState("");
  const [ruleTrigger, setRuleTrigger] = useState<WorkflowTrigger>("new_lead");
  const [ruleAction, setRuleAction] = useState<WorkflowAction>("create_email_draft");
  const [creating, setCreating] = useState(false);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const [runs, setRuns] = useState<WorkflowRun[]>([]);
  const [runsLoading, setRunsLoading] = useState(false);
  const [runsError, setRunsError] = useState("");
  const [runWorkflow, setRunWorkflow] = useState("");
  const [runStatus, setRunStatus] = useState("");
  const [retryingId, setRetryingId] = useState<string | null>(null);
  const [retryMessage, setRetryMessage] = useState("");

  const loadRules = useCallback(async () => {
    setRulesLoading(true);
    setRulesError("");
    try {
      const res = await fetch("/api/admin/workflows");
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (res.status === 401) {
          router.push("/admin/login");
          return;
        }
        setRulesError(data.error ?? "Could not load workflow rules.");
        return;
      }
      setRules(data.workflows ?? data.rules ?? []);
    } catch {
      setRulesError("Could not load workflow rules. Please check your connection and try again.");
    } finally {
      setRulesLoading(false);
    }
  }, [router]);

  const loadRuns = useCallback(async () => {
    setRunsLoading(true);
    setRunsError("");
    const params = new URLSearchParams();
    if (runWorkflow) params.set("workflow_id", runWorkflow);
    if (runStatus) params.set("status", runStatus);
    try {
      const res = await fetch(`/api/admin/workflow-runs?${params}`);
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (res.status === 401) {
          router.push("/admin/login");
          return;
        }
        setRunsError(data.error ?? "Could not load workflow runs.");
        return;
      }
      setRuns(data.workflowRuns ?? data.runs ?? []);
    } catch {
      setRunsError("Could not load workflow runs. Please check your connection and try again.");
    } finally {
      setRunsLoading(false);
    }
  }, [runWorkflow, runStatus, router]);

  useEffect(() => {
    loadRules();
  }, [loadRules]);

  useEffect(() => {
    loadRuns();
  }, [loadRuns]);

  function ruleNameFor(id: string | null) {
    return rules.find((r) => r.id === id)?.name ?? id;
  }

  async function createRule() {
    if (!ruleName.trim()) {
      setRuleMessage("Give the rule a name first.");
      return;
    }
    setCreating(true);
    setRuleMessage("");
    try {
      const res = await fetch("/api/admin/workflows", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: ruleName.trim(), trigger: ruleTrigger, action: ruleAction }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (res.status === 401) {
          router.push("/admin/login");
          return;
        }
        setRuleMessage(data.error ?? "Could not create the rule.");
        return;
      }
      const rule = (data.workflow ?? data.rule) as WorkflowRule | undefined;
      if (rule) setRules((rs) => [rule, ...rs]);
      else loadRules();
      setRuleName("");
      setRuleMessage("Rule created.");
    } catch {
      setRuleMessage("Could not create the rule. Please try again.");
    } finally {
      setCreating(false);
    }
  }

  async function toggleRule(rule: WorkflowRule) {
    setTogglingId(rule.id);
    setRuleMessage("");
    try {
      const res = await fetch(`/api/admin/workflows/${rule.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ enabled: !rule.enabled }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setRuleMessage(data.error ?? "Could not update the rule.");
        setTogglingId(null);
        return;
      }
      const updated = (data.workflow ?? data.rule) as WorkflowRule | undefined;
      setRules((rs) =>
        rs.map((r) => (r.id === rule.id ? (updated ?? { ...r, enabled: !r.enabled }) : r)),
      );
    } catch {
      setRuleMessage("Could not update the rule. Please try again.");
    } finally {
      setTogglingId(null);
    }
  }

  async function deleteRule(rule: WorkflowRule) {
    setDeletingId(rule.id);
    setRuleMessage("");
    try {
      const res = await fetch(`/api/admin/workflows/${rule.id}`, { method: "DELETE" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        // The API answers 409 when the rule still has runs — show that as-is.
        setRuleMessage(data.error ?? "Could not delete the rule.");
        setDeletingId(null);
        return;
      }
      setRules((rs) => rs.filter((r) => r.id !== rule.id));
      setRuleMessage("Rule deleted.");
    } catch {
      setRuleMessage("Could not delete the rule. Please try again.");
    } finally {
      setDeletingId(null);
    }
  }

  async function retryRun(run: WorkflowRun) {
    setRetryingId(run.id);
    setRetryMessage("");
    try {
      const res = await fetch("/api/admin/workflow-runs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ runId: run.id, action: "retry" }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (res.status === 401) {
          router.push("/admin/login");
          return;
        }
        setRetryMessage(data.error ?? "Could not retry the run.");
        return;
      }
      setRetryMessage("Retry started — the run list will refresh.");
      loadRuns();
    } catch {
      setRetryMessage("Could not retry the run. Please try again.");
    } finally {
      setRetryingId(null);
    }
  }

  return (
    <div>
      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-heading text-xl font-bold text-navy">Workflows</h2>
        <span className="text-sm text-muted">
          {rules.filter((r) => r.enabled).length} of {rules.length} rules enabled
        </span>
      </div>
      <p className="mt-1 text-sm text-muted">
        Rules run automatically when a lead, booking or enquiry arrives — for example, drafting a follow-up email
        or marking a lead as Contacted.
      </p>

      {/* New rule */}
      <div className="mt-4 grid gap-3 rounded-2xl bg-mist p-4 sm:grid-cols-[1fr_180px_220px_auto] sm:items-end">
        <div>
          <label htmlFor="workflow-name" className="mb-1.5 block text-sm font-semibold text-navy">
            Rule name
          </label>
          <input
            id="workflow-name"
            value={ruleName}
            onChange={(e) => setRuleName(e.target.value)}
            placeholder="e.g. Draft a welcome email for new leads"
            className={`${inputCls} w-full`}
          />
        </div>
        <div>
          <label htmlFor="workflow-trigger" className="mb-1.5 block text-sm font-semibold text-navy">
            When
          </label>
          <select
            id="workflow-trigger"
            value={ruleTrigger}
            onChange={(e) => setRuleTrigger(e.target.value as WorkflowTrigger)}
            className={`${inputCls} w-full`}
          >
            {WORKFLOW_TRIGGERS.map((t) => (
              <option key={t} value={t}>
                {WORKFLOW_TRIGGER_LABELS[t]}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="workflow-action" className="mb-1.5 block text-sm font-semibold text-navy">
            Do this
          </label>
          <select
            id="workflow-action"
            value={ruleAction}
            onChange={(e) => setRuleAction(e.target.value as WorkflowAction)}
            className={`${inputCls} w-full`}
          >
            {WORKFLOW_ACTIONS.map((a) => (
              <option key={a} value={a}>
                {WORKFLOW_ACTION_LABELS[a]}
              </option>
            ))}
          </select>
        </div>
        <button
          onClick={createRule}
          disabled={creating}
          className="rounded-full bg-electric px-6 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-electric-dark disabled:opacity-60"
        >
          {creating ? "Creating…" : "Create rule"}
        </button>
      </div>
      {ruleMessage && (
        <p
          role="status"
          className={`mt-3 text-sm font-medium ${ruleMessage === "Rule created." || ruleMessage === "Rule deleted." ? "text-teal-800" : "text-red-700"}`}
        >
          {ruleMessage}
        </p>
      )}
      {rulesError && (
        <div role="alert" className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
          {rulesError}
        </div>
      )}

      {/* Rules list */}
      <div className="mt-4 overflow-x-auto rounded-2xl border border-slate-100 bg-white shadow-sm">
        <table className="w-full min-w-[720px] text-left text-sm">
          <thead>
            <tr className="border-b border-slate-100 bg-mist/60 text-xs uppercase tracking-wide text-muted">
              <th className="px-4 py-3 font-semibold">Rule</th>
              <th className="px-4 py-3 font-semibold">Trigger</th>
              <th className="px-4 py-3 font-semibold">Action</th>
              <th className="px-4 py-3 font-semibold">Enabled</th>
              <th className="px-4 py-3 font-semibold">Created</th>
              <th className="px-4 py-3 font-semibold"> </th>
            </tr>
          </thead>
          <tbody>
            {rulesLoading ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-muted">
                  Loading workflow rules…
                </td>
              </tr>
            ) : rules.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-muted">
                  No workflow rules yet.
                </td>
              </tr>
            ) : (
              rules.map((r) => (
                <tr key={r.id} className="border-b border-slate-50 transition last:border-0 hover:bg-mist/60">
                  <td className="px-4 py-3 font-semibold text-navy">{r.name}</td>
                  <td className="px-4 py-3 text-ink">{WORKFLOW_TRIGGER_LABELS[r.trigger] ?? r.trigger}</td>
                  <td className="px-4 py-3 text-ink">{WORKFLOW_ACTION_LABELS[r.action] ?? r.action}</td>
                  <td className="px-4 py-3">
                    <button
                      type="button"
                      role="switch"
                      aria-checked={r.enabled}
                      aria-label={`${r.enabled ? "Disable" : "Enable"} rule ${r.name}`}
                      onClick={() => toggleRule(r)}
                      disabled={togglingId === r.id}
                      className={`relative h-6 w-11 rounded-full transition disabled:opacity-60 ${
                        r.enabled ? "bg-teal" : "bg-slate-300"
                      }`}
                    >
                      <span
                        className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${
                          r.enabled ? "left-[22px]" : "left-0.5"
                        }`}
                      />
                    </button>
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap text-muted">{formatDate(r.created_at)}</td>
                  <td className="px-4 py-3 text-right">
                    <button
                      onClick={() => deleteRule(r)}
                      disabled={deletingId === r.id}
                      className="text-sm font-semibold text-red-700 underline disabled:opacity-60"
                    >
                      {deletingId === r.id ? "Deleting…" : "Delete"}
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Run history */}
      <h3 className="mt-10 font-heading text-xl font-bold text-navy">Run history</h3>
      <p className="mt-1 text-sm text-muted">
        Every time a rule ran — what triggered it, whether it worked, and what went wrong when it did not.
      </p>
      <div className="mt-4 flex flex-wrap gap-3">
        <select
          value={runWorkflow}
          onChange={(e) => setRunWorkflow(e.target.value)}
          aria-label="Filter runs by workflow"
          className={inputCls}
        >
          <option value="">All workflows</option>
          {rules.map((r) => (
            <option key={r.id} value={r.id}>
              {r.name}
            </option>
          ))}
        </select>
        <select
          value={runStatus}
          onChange={(e) => setRunStatus(e.target.value)}
          aria-label="Filter runs by status"
          className={inputCls}
        >
          <option value="">All statuses</option>
          <option value="Success">Success</option>
          <option value="Failed">Failed</option>
        </select>
      </div>
      {retryMessage && (
        <p
          role="status"
          className={`mt-3 text-sm font-medium ${retryMessage.startsWith("Retry started") ? "text-teal-800" : "text-red-700"}`}
        >
          {retryMessage}
        </p>
      )}
      {runsError && (
        <div role="alert" className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
          {runsError}
        </div>
      )}
      <div className="mt-4 overflow-x-auto rounded-2xl border border-slate-100 bg-white shadow-sm">
        <table className="w-full min-w-[720px] text-left text-sm">
          <thead>
            <tr className="border-b border-slate-100 bg-mist/60 text-xs uppercase tracking-wide text-muted">
              <th className="px-4 py-3 font-semibold">Workflow</th>
              <th className="px-4 py-3 font-semibold">Trigger</th>
              <th className="px-4 py-3 font-semibold">Status</th>
              <th className="px-4 py-3 font-semibold">Detail</th>
              <th className="px-4 py-3 font-semibold">When</th>
              <th className="px-4 py-3 font-semibold"> </th>
            </tr>
          </thead>
          <tbody>
            {runsLoading ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-muted">
                  Loading run history…
                </td>
              </tr>
            ) : runs.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-muted">
                  No workflow runs yet.
                </td>
              </tr>
            ) : (
              runs.map((run) => (
                <tr key={run.id} className="border-b border-slate-50 transition last:border-0 hover:bg-mist/60">
                  <td className="px-4 py-3 font-semibold text-navy">{ruleNameFor(run.workflow_id)}</td>
                  <td className="px-4 py-3 text-ink">{run.trigger_event}</td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-block rounded-full px-3 py-1 text-xs font-bold ${WORKFLOW_RUN_STATUS_STYLES[run.status] ?? "bg-slate-100 text-slate-500"}`}
                    >
                      {run.status}
                    </span>
                  </td>
                  <td className="max-w-xs px-4 py-3 text-ink">
                    {run.status === "Failed" && run.error ? (
                      <span className="text-red-700">{run.error}</span>
                    ) : (
                      run.detail || "—"
                    )}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap text-muted">{formatDate(run.created_at)}</td>
                  <td className="px-4 py-3 text-right">
                    {run.status === "Failed" && (
                      <button
                        onClick={() => retryRun(run)}
                        disabled={retryingId === run.id}
                        className="rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-navy transition hover:border-electric hover:text-electric disabled:opacity-60"
                      >
                        {retryingId === run.id ? "Retrying…" : "Retry"}
                      </button>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
