import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase-server";
import { getAdminAllowList, isAdminEmail } from "@/lib/admin-server";

/**
 * POST /api/admin/login — admin sign-in (Phase 4).
 * Body: { email, password }. Uses Supabase Auth (email/password) via the
 * server client, so the session is stored in httpOnly cookies.
 * The allow-list (ADMIN_EMAILS) is enforced here as well as in the
 * admin pages: a signed-in user who is not on the list is signed straight
 * back out and gets a 403. If ADMIN_EMAILS is not set, any authenticated
 * user can log in — see src/lib/admin.ts; set it before going live.
 * Never returns which part of the credentials was wrong.
 */
export async function POST(request: Request) {
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid request." }, { status: 400 });
  }
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = typeof body.password === "string" ? body.password : "";
  if (!email || !password) {
    return NextResponse.json({ ok: false, error: "Email and password are required." }, { status: 400 });
  }

  let supabase;
  try {
    supabase = await createSupabaseServerClient();
  } catch {
    return NextResponse.json(
      { ok: false, error: "Admin login is not set up yet — the Supabase project has not been connected." },
      { status: 503 }
    );
  }

  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error || !data.user) {
    return NextResponse.json({ ok: false, error: "Invalid email or password." }, { status: 401 });
  }

  if (!isAdminEmail(data.user.email)) {
    await supabase.auth.signOut();
    return NextResponse.json(
      { ok: false, error: "This account is not authorised for admin access." },
      { status: 403 }
    );
  }

  if (getAdminAllowList().length === 0) {
    console.warn("GServ AI admin login: ADMIN_EMAILS is not set — any authenticated user can access /admin. Set ADMIN_EMAILS before going live.");
  }

  return NextResponse.json({ ok: true });
}
