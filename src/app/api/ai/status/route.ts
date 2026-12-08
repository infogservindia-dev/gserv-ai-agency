import { connection, NextResponse } from "next/server";
import { getAiStatus } from "@/lib/ai";
import { isSupabaseConfigured } from "@/lib/supabase";

// This route reads env vars at request time. In Next.js 16 (Cache
// Components) a plain GET handler would be prerendered at build time and
// the status would reflect the build machine's env vars instead of the
// live server's — so we await connection() to make it dynamic.

/**
 * GET /api/ai/status — honest integration status for the /live-demo
 * status row. Reports ONLY whether things are configured — never any
 * key value, never a "connected" claim that has not been verified:
 *   ai: { configured, provider, model, mode: "live" | "demo" }
 *   db: { configured }  (Supabase env vars present)
 * configured is true only when a real key (GEMINI_API_KEY, or the
 * legacy AI_API_KEY fallback) is set; mode is "live" only then.
 * The frontend shows "NOT CONFIGURED — demo mode" until a provider key
 * is actually set in Vercel.
 */
export async function GET() {
  await connection();
  const ai = getAiStatus();
  return NextResponse.json({
    ai: {
      configured: ai.configured,
      provider: ai.provider,
      model: ai.model,
      mode: ai.mode,
    },
    db: { configured: isSupabaseConfigured() },
  });
}
