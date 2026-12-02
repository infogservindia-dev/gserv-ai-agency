import { redirect } from "next/navigation";
import AdminDashboard from "@/components/AdminDashboard";

/**
 * This page reads the Supabase Auth session from cookies
 * (getAdminSession -> createSupabaseServerClient -> cookies()), so it
 * cannot be statically prerendered once Supabase is configured — the
 * build failed with "uncached or runtime data during prerendering" on
 * /admin. With Cache Components enabled (Next.js 16), `dynamic =
 * 'force-dynamic'` is removed; `instant = false` marks this segment as
 * allowed to block and render at request time instead.
 */
export const instant = false;
import { getAdminSession } from "@/lib/admin-server";
import type { Enquiry } from "@/lib/admin";
import { createSupabaseServerClient, isAdminBackendConfigured } from "@/lib/supabase-server";

/**
 * Admin dashboard page (Phase 4) — server component.
 * - No Supabase configured yet → shows the setup steps instead of a
 *   sign-in loop (the Supabase project is still being created).
 * - No admin session → redirects to /admin/login. (src/proxy.ts also
 *   redirects /admin/* to /admin/login when no auth cookie is present.)
 * - Session present → loads the first page of enquiries server-side and
 *   renders the dashboard. All later loads/updates go through
 *   /api/admin/enquiries with the same session check.
 *
 * See src/lib/admin.ts for the allow-list caveat: this page enforces the
 * ADMIN_EMAILS allow-list in the app, but the Phase 1 RLS policies still
 * allow any authenticated user at the database level until Phase 4 adds
 * a tightening migration. Do not describe this page as fully admin-only
 * until that migration is applied.
 */
export default async function AdminPage() {
  if (!isAdminBackendConfigured()) {
    return (
      <section className="mx-auto max-w-2xl px-4 py-16 sm:py-24">
        <h1 className="font-heading text-3xl font-bold text-navy">Admin dashboard — not connected yet</h1>
        <p className="mt-3 text-sm leading-relaxed text-muted">
          The dashboard code is ready, but the new gserv-ai-agency Supabase project has not been created yet, so there
          is no database or admin login to connect to.
        </p>
        <ol className="mt-6 list-decimal space-y-2 pl-5 text-sm leading-relaxed text-ink">
          <li>Create the new free Supabase project named <strong>gserv-ai-agency</strong> (separate from the GServ marketplace project).</li>
          <li>Run <code className="rounded bg-mist px-1.5 py-0.5">supabase/migrations/0001_create_enquiries.sql</code> in the SQL Editor.</li>
          <li>Set <code className="rounded bg-mist px-1.5 py-0.5">NEXT_PUBLIC_SUPABASE_URL</code>, <code className="rounded bg-mist px-1.5 py-0.5">NEXT_PUBLIC_SUPABASE_ANON_KEY</code>, <code className="rounded bg-mist px-1.5 py-0.5">SUPABASE_SERVICE_ROLE_KEY</code> and <code className="rounded bg-mist px-1.5 py-0.5">ADMIN_EMAILS</code> in Vercel, then redeploy.</li>
          <li>Create the admin user in Supabase Authentication → Users, then sign in at /admin/login.</li>
        </ol>
      </section>
    );
  }

  const session = await getAdminSession();
  if (!session) redirect("/admin/login");

  let initialEnquiries: Enquiry[] = [];
  let initialTotal = 0;
  try {
    const result = await loadInitial();
    initialEnquiries = result.rows;
    initialTotal = result.total;
  } catch (err) {
    console.error("GServ AI admin initial load failed", err);
    return (
      <section className="mx-auto max-w-2xl px-4 py-16">
        <h1 className="font-heading text-3xl font-bold text-navy">Could not load enquiries</h1>
        <p className="mt-3 text-sm text-muted">
          The admin session is valid, but the enquiries could not be loaded. Check that the migration has been run in the new Supabase project and try again.
        </p>
      </section>
    );
  }

  return (
    <AdminDashboard
      initialEnquiries={initialEnquiries}
      initialTotal={initialTotal}
      allowListConfigured={session.allowListConfigured}
      adminEmail={session.user.email}
    />
  );
}

async function loadInitial() {
  const supabase = await createSupabaseServerClient();
  const { data, error, count } = await supabase
    .from("enquiries")
    .select("*", { count: "exact" })
    .order("created_at", { ascending: false })
    .range(0, 19);
  if (error) throw error;
  return { rows: data ?? [], total: count ?? 0 };
}
