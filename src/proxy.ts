import { NextResponse, type NextRequest } from "next/server";

/**
 * Route guard for /admin/* (Phase 5).
 *
 * Next.js 16 uses `proxy.ts` (the `middleware` file convention is
 * deprecated). This proxy runs before the route renders and redirects to
 * /admin/login when no Supabase auth cookie is present.
 *
 * It is a LIGHTWEIGHT presence check only: it looks for a cookie named
 * `sb-<project-ref>-auth-token` (the cookie Supabase Auth sets on login).
 * It does NOT verify the session — a forged or expired cookie passes
 * this check, and the real verification happens in the admin page
 * (src/app/admin/page.tsx) and the admin API routes, which call
 * supabase.auth.getUser() and enforce the ADMIN_EMAILS allow-list.
 * Do not rely on this proxy alone for security.
 *
 * /admin/login is excluded so a signed-out admin can reach the sign-in form.
 * If Supabase is not configured yet there will be no auth cookie, so
 * /admin redirects to /admin/login, which explains the setup steps.
 */
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (pathname === "/admin/login" || pathname.startsWith("/admin/login/")) {
    return NextResponse.next();
  }
  const hasAuthCookie = request.cookies
    .getAll()
    .some((cookie) => cookie.name.startsWith("sb-") && cookie.name.includes("-auth-token"));
  if (!hasAuthCookie) {
    const loginUrl = new URL("/admin/login", request.url);
    return NextResponse.redirect(loginUrl);
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*"],
};
