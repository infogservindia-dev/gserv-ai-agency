import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase-server";
import { getAdminSession } from "@/lib/admin-server";
import { getClientIp, isAiRateLimited } from "@/lib/rate-limit";
import { generateAiText } from "@/lib/ai";
import { parseSocialDraftText } from "@/lib/workflows";
import { isValidSocialDraftStatus, isValidSocialPlatform } from "@/lib/admin";

function clean(v: unknown): string {
  return typeof v === "string" ? v.trim().replace(/\s+/g, " ") : "";
}

const PLATFORM_TONE: Record<string, string> = {
  Instagram: "friendly and warm, emoji are welcome",
  Facebook: "friendly and conversational",
  LinkedIn: "professional and business-focused",
  X: "concise and punchy, under 280 characters for the caption",
};

/**
 * GET /api/admin/social-drafts — admin-only social draft listing (Phase 3).
 * Query params: platform, status, page, limit.
 * Reads go through the admin's own Supabase session (RLS applies).
 * Returns { ok, drafts, total, page, pageSize }.
 */
export async function GET(request: Request) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ ok: false, error: "Not signed in." }, { status: 401 });
  }

  const url = new URL(request.url);
  const platform = url.searchParams.get("platform") ?? "";
  const status = url.searchParams.get("status") ?? "";
  const page = Math.max(1, Number(url.searchParams.get("page") ?? "1") || 1);
  const limit = Math.min(50, Math.max(1, Number(url.searchParams.get("limit") ?? "20") || 20));

  if (platform && !isValidSocialPlatform(platform)) {
    return NextResponse.json({ ok: false, error: "Invalid platform filter." }, { status: 400 });
  }
  if (status && !isValidSocialDraftStatus(status)) {
    return NextResponse.json({ ok: false, error: "Invalid status filter." }, { status: 400 });
  }

  let supabase;
  try {
    supabase = await createSupabaseServerClient();
  } catch {
    return NextResponse.json({ ok: false, error: "Supabase is not configured yet." }, { status: 503 });
  }

  let query = supabase
    .from("social_drafts")
    .select("*", { count: "exact" })
    .order("created_at", { ascending: false });
  if (platform) query = query.eq("platform", platform);
  if (status) query = query.eq("status", status);

  const from = (page - 1) * limit;
  const { data, error, count } = await query.range(from, from + limit - 1);
  if (error) {
    console.error("GServ AI admin social drafts list failed", error.message);
    return NextResponse.json({ ok: false, error: "Could not load social drafts." }, { status: 500 });
  }
  return NextResponse.json({ ok: true, drafts: data ?? [], total: count ?? 0, page, pageSize: limit });
}

/**
 * POST /api/admin/social-drafts — generate an AI social caption (Phase 3).
 * Body: { platform (Instagram|Facebook|LinkedIn|X, required),
 *         topic (2–200 chars, required), category? (≤100) }
 * The draft is saved with status "Draft" — nothing is posted.
 * If AI is not configured, returns 503 and NO draft is invented.
 * Rate-limited: 10 / 10 min per IP.
 */
export async function POST(request: Request) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ ok: false, error: "Not signed in." }, { status: 401 });
  }

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid request. Please try again." }, { status: 400 });
  }

  if (isAiRateLimited(getClientIp(request))) {
    return NextResponse.json(
      { ok: false, error: "Too many requests right now. Please wait a few minutes and try again." },
      { status: 429 }
    );
  }

  const platform = clean(body.platform);
  const topic = clean(body.topic);
  const category = clean(body.category);
  if (!isValidSocialPlatform(platform)) {
    return NextResponse.json(
      { ok: false, error: "Please pick a platform: Instagram, Facebook, LinkedIn or X." },
      { status: 400 }
    );
  }
  if (topic.length < 2 || topic.length > 200) {
    return NextResponse.json({ ok: false, error: "Please enter a topic of up to 200 characters." }, { status: 400 });
  }
  if (category.length > 100) {
    return NextResponse.json({ ok: false, error: "Category is too long." }, { status: 400 });
  }

  let result;
  try {
    result = await generateAiText({
      purpose: "social",
      systemPrompt:
        `You are an assistant for GServ AI, an AI automation agency in India. ` +
        `Write a social media caption for ${platform} — ${PLATFORM_TONE[platform]}. ` +
        `Keep the caption under 150 words. End with a line starting ` +
        `'Hashtags:' followed by 3–8 relevant hashtags. Do not invent ` +
        `prices, discounts or promises.`,
      userPrompt:
        `Write a ${platform} caption about: ${topic}.` +
        (category ? ` Category: ${category}.` : ""),
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "AI request failed";
    console.error("GServ AI social draft generation failed", message);
    if (message === "AI is not configured") {
      return NextResponse.json(
        { ok: false, error: "AI is not configured yet, so no draft can be generated. Please set up the AI provider first." },
        { status: 503 }
      );
    }
    return NextResponse.json(
      { ok: false, error: "The AI service could not generate a draft. Please try again." },
      { status: 502 }
    );
  }

  const { caption, hashtags } = parseSocialDraftText(result.text);

  let supabase;
  try {
    supabase = await createSupabaseServerClient();
  } catch {
    return NextResponse.json({ ok: false, error: "Supabase is not configured yet." }, { status: 503 });
  }

  const { data, error } = await supabase
    .from("social_drafts")
    .insert({
      business_id: "gserv-ai",
      platform,
      caption,
      hashtags,
      status: "Draft",
    })
    .select("*")
    .single();
  if (error || !data) {
    console.error("GServ AI social draft insert failed", error?.message);
    return NextResponse.json({ ok: false, error: "Could not save the draft." }, { status: 500 });
  }
  return NextResponse.json({ ok: true, draft: data });
}
