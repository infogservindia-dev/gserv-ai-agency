import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase-server";

/** POST /api/admin/logout — signs the admin out (clears auth cookies). */
export async function POST() {
  try {
    const supabase = await createSupabaseServerClient();
    await supabase.auth.signOut();
  } catch {
    // Supabase not configured — nothing to sign out of.
  }
  return NextResponse.json({ ok: true });
}
