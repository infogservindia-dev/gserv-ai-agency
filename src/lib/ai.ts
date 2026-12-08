/**
 * Secure server-side AI integration layer (Phase 1, hardened).
 *
 * SERVER ONLY — never import this file from a client component.
 * API keys come only from environment variables (never hardcoded,
 * never sent to the browser):
 *   GEMINI_API_KEY — Google Gemini API key (server-only env var).
 *                    This is the primary key the chat reads.
 *   AI_API_KEY     — legacy fallback, used ONLY when GEMINI_API_KEY
 *                    is unset. Kept so the existing Vercel setting
 *                    keeps working until GEMINI_API_KEY is added.
 *   AI_PROVIDER    — "openai" | "gemini" | "none" (default: "gemini"
 *                    when a Gemini key is present, else "none")
 *   AI_MODEL       — optional model override (default for Gemini:
 *                    gemini-3.5-flash-lite)
 *   OPENAI_BASE_URL — optional OpenAI-compatible base URL
 *
 * Providers are called with plain fetch — no new paid SDKs.
 *   - "openai": OpenAI-compatible chat completions endpoint.
 *   - "gemini": Google Gemini generateContent endpoint
 *     (generativelanguage.googleapis.com).
 *
 * HONEST ERRORS, NO FAKE REPLIES: this layer NEVER returns a canned
 * or hardcoded reply for chat. When no key is configured, or the
 * provider fails (timeout / rate limit / 5xx / bad key), it throws an
 * AiError and the API route answers with an honest HTTP 502/503 error
 * instead of pretending an AI answer was generated. The old canned
 * demo replies file was deleted — no fallback text exists anywhere
 * in the chat path.
 *
 * Proof of a real Gemini call: every provider attempt logs one line
 * with model, HTTP status and latency (never the key, never prompt
 * or response content). Usage is also logged to ai_usage_logs.
 */

import { buildSystemPrompt, getBusiness, type BusinessProfile } from "@/lib/business";
import { getSupabaseServiceClient, isSupabaseConfigured } from "@/lib/supabase";

export type AiMode = "whatsapp" | "support" | "email" | "social";
// "email" | "social" are server-internal only (AI drafting for Phase 3).
// The public /api/ai/chat route still validates mode whatsapp|support
// only — see src/app/api/ai/chat/route.ts isValidMode().
export type AiProvider = "openai" | "gemini" | "none";

export type AiStatus = {
  configured: boolean;
  provider: AiProvider;
  model: string | null;
  mode: "live" | "demo";
};

export type AiChatMessage = { role: "user" | "assistant"; content: string };

export type AiChatResult = {
  mode: "live";
  reply: string;
  provider: AiProvider;
};

/**
 * Classified AI failure. The API route maps `kind` to an honest HTTP
 * error — the chat never falls back to a canned reply.
 *   not_configured — no usable API key is set
 *   timeout        — the provider did not answer within the timeout
 *   rate_limited   — the provider answered 429 (quota/rate limit)
 *   auth           — the provider answered 401/403 (bad/revoked key)
 *   unavailable    — any other provider error (5xx, empty reply, …)
 */
export type AiErrorKind = "not_configured" | "timeout" | "rate_limited" | "auth" | "unavailable";

export class AiError extends Error {
  readonly kind: AiErrorKind;
  readonly providerStatus?: number;
  constructor(kind: AiErrorKind, message: string, providerStatus?: number) {
    super(message);
    this.name = "AiError";
    this.kind = kind;
    this.providerStatus = providerStatus;
  }
}

export type AiUsageEntry = {
  at: string;
  businessId: string;
  mode: AiMode;
  provider: AiProvider;
  ok: boolean;
  promptChars: number;
  replyChars: number;
  error?: string;
};

/** In-memory usage log (per server instance, capped). */
const usageLog: AiUsageEntry[] = [];
export function getAiUsageLog(): AiUsageEntry[] {
  return [...usageLog].reverse();
}

/**
 * The provider API key, server-side only.
 * GEMINI_API_KEY is the primary key. AI_API_KEY is kept ONLY as a
 * legacy fallback while the Vercel setting is migrated — if both are
 * set, GEMINI_API_KEY wins. The returned value is never sent to the
 * browser; it is used only in server-side fetch calls.
 */
function getApiKey(): string {
  return (process.env.GEMINI_API_KEY?.trim() || process.env.AI_API_KEY?.trim() || "");
}

function getProvider(): AiProvider {
  const raw = (process.env.AI_PROVIDER ?? "").trim().toLowerCase();
  if (raw === "openai" || raw === "gemini") return raw;
  // No explicit provider: a Gemini key means Gemini.
  return getApiKey().length > 0 ? "gemini" : "none";
}

function defaultModel(provider: AiProvider): string {
  if (provider === "openai") return "gpt-4o-mini";
  if (provider === "gemini") return "gemini-3.5-flash-lite";
  return "";
}

/** Map a provider HTTP failure to an AiError kind (never leaks details). */
function classifyProviderError(status: number, bodyText: string): AiError {
  if (status === 401 || status === 403) {
    return new AiError("auth", "AI is not configured correctly. Please contact the team.", status);
  }
  if (status === 429) {
    return new AiError(
      "rate_limited",
      "The AI service is busy right now (rate limit). Please try again in a few minutes.",
      status
    );
  }
  if (status >= 500) {
    return new AiError("unavailable", "The AI service is unavailable right now. Please try again in a few minutes.", status);
  }
  return new AiError(
    "unavailable",
    "The AI service could not answer right now. Please try again in a few minutes.",
    status
  );
}

/**
 * One log line per Gemini/OpenAI call attempt — the proof a real
 * provider request happened. Records only model, HTTP status and
 * latency. Never the key, never prompt or response content.
 */
function logProviderCall(args: {
  provider: AiProvider;
  model: string;
  httpStatus: number | "timeout" | "network";
  durationMs: number;
}): void {
  console.log("GServ AI provider call", {
    provider: args.provider,
    model: args.model,
    httpStatus: args.httpStatus,
    durationMs: args.durationMs,
  });
}

export function getAiStatus(): AiStatus {
  const provider = getProvider();
  const apiKey = getApiKey();
  const configured = provider !== "none" && apiKey.length > 0;
  return {
    configured,
    provider,
    model: configured ? process.env.AI_MODEL?.trim() || defaultModel(provider) : null,
    mode: configured ? "live" : "demo",
  };
}

export function isAiConfigured(): boolean {
  return getAiStatus().configured;
}

async function logUsage(entry: AiUsageEntry): Promise<void> {
  usageLog.push(entry);
  if (usageLog.length > 100) usageLog.splice(0, usageLog.length - 100);
  console.log("GServ AI usage", {
    mode: entry.mode,
    provider: entry.provider,
    ok: entry.ok,
    promptChars: entry.promptChars,
    replyChars: entry.replyChars,
    ...(entry.error ? { error: entry.error } : {}),
  });
  // Best-effort Supabase insert — never fail the reply if the table
  // does not exist yet (migration 0004 not run) or Supabase is down.
  if (!isSupabaseConfigured()) return;
  try {
    const supabase = getSupabaseServiceClient();
    const insert = supabase.from("ai_usage_logs").insert({
      business_id: entry.businessId,
      mode: entry.mode,
      provider: entry.provider,
      prompt_chars: entry.promptChars,
      reply_chars: entry.replyChars,
      ok: entry.ok,
      error: entry.error ?? null,
    });
    // Bound the wait so a slow database never delays the reply.
    await Promise.race([
      insert,
      new Promise((resolve) => setTimeout(resolve, 1500)),
    ]);
  } catch {
    // Logging failure is silent by design.
  }
}

async function callOpenAI(
  model: string,
  systemPrompt: string,
  history: AiChatMessage[],
  message: string,
  timeoutMs: number
): Promise<string> {
  const base = (process.env.OPENAI_BASE_URL?.trim() || "https://api.openai.com/v1").replace(/\/$/, "");
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  const startedAt = Date.now();
  try {
    const res = await fetch(`${base}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${getApiKey()}`,
      },
      body: JSON.stringify({
        model,
        messages: [
          { role: "system", content: systemPrompt },
          ...history.map((m) => ({ role: m.role, content: m.content })),
          { role: "user", content: message },
        ],
        temperature: 0.7,
        max_tokens: 400,
      }),
      signal: controller.signal,
    });
    logProviderCall({ provider: "openai", model, httpStatus: res.status, durationMs: Date.now() - startedAt });
    if (!res.ok) {
      await res.text().catch(() => "");
      throw classifyProviderError(res.status, "");
    }
    const data = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const reply = data.choices?.[0]?.message?.content?.trim();
    if (!reply) throw new AiError("unavailable", "The AI service returned an empty reply. Please try again.");
    return reply;
  } catch (err) {
    if (err instanceof AiError) throw err;
    if (err instanceof Error && err.name === "AbortError") {
      logProviderCall({ provider: "openai", model, httpStatus: "timeout", durationMs: Date.now() - startedAt });
      throw new AiError("timeout", "The AI service took too long to answer. Please try again.");
    }
    logProviderCall({ provider: "openai", model, httpStatus: "network", durationMs: Date.now() - startedAt });
    throw new AiError("unavailable", "The AI service is unavailable right now. Please try again in a few minutes.");
  } finally {
    clearTimeout(timer);
  }
}

async function callGemini(
  model: string,
  systemPrompt: string,
  history: AiChatMessage[],
  message: string,
  timeoutMs: number
): Promise<string> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  const startedAt = Date.now();
  try {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(getApiKey())}`;
    // Conversation context: the last ≤10 turns are sent as `contents`
    // (user/model roles) before the new message, so Gemini answers
    // with the conversation so far in mind.
    const contents = [
      ...history.map((m) => ({
        role: m.role === "assistant" ? "model" : "user",
        parts: [{ text: m.content }],
      })),
      { role: "user", parts: [{ text: message }] },
    ];
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        system_instruction: { parts: [{ text: systemPrompt }] },
        contents,
        generationConfig: { temperature: 0.7, maxOutputTokens: 400 },
      }),
      signal: controller.signal,
    });
    logProviderCall({ provider: "gemini", model, httpStatus: res.status, durationMs: Date.now() - startedAt });
    if (!res.ok) {
      await res.text().catch(() => "");
      throw classifyProviderError(res.status, "");
    }
    const data = (await res.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    const reply = data.candidates?.[0]?.content?.parts?.map((p) => p.text ?? "").join("").trim();
    if (!reply) throw new AiError("unavailable", "The AI service returned an empty reply. Please try again.");
    return reply;
  } catch (err) {
    if (err instanceof AiError) throw err;
    if (err instanceof Error && err.name === "AbortError") {
      logProviderCall({ provider: "gemini", model, httpStatus: "timeout", durationMs: Date.now() - startedAt });
      throw new AiError("timeout", "The AI service took too long to answer. Please try again.");
    }
    logProviderCall({ provider: "gemini", model, httpStatus: "network", durationMs: Date.now() - startedAt });
    throw new AiError("unavailable", "The AI service is unavailable right now. Please try again in a few minutes.");
  } finally {
    clearTimeout(timer);
  }
}

export type AiTextResult = {
  mode: "live";
  text: string;
  provider: AiProvider;
};

/**
 * Generate draft text (email or social caption) with live AI.
 *
 * Unlike generateAiReply, this NEVER returns canned demo text: when no
 * provider/key is configured it throws Error("AI is not configured"),
 * and the caller decides the fallback (the admin draft routes answer
 * 503). On a provider failure it also throws, after logging the failure.
 * Usage is logged with the purpose ("email" | "social") as the mode.
 */
export async function generateAiText(args: {
  purpose: "email" | "social";
  systemPrompt: string;
  userPrompt: string;
  businessId?: string;
}): Promise<AiTextResult> {
  const businessId = args.businessId?.trim() || "gserv-ai";
  const status = getAiStatus();

  if (!status.configured) {
    await logUsage({
      at: new Date().toISOString(),
      businessId,
      mode: args.purpose,
      provider: "none",
      ok: false,
      promptChars: args.userPrompt.length,
      replyChars: 0,
      error: "AI is not configured",
    });
    throw new AiError("not_configured", "AI is not configured");
  }

  const model = status.model ?? defaultModel(status.provider);
  try {
    const text =
      status.provider === "gemini"
        ? await callGemini(model, args.systemPrompt, [], args.userPrompt, 8000)
        : await callOpenAI(model, args.systemPrompt, [], args.userPrompt, 8000);
    await logUsage({
      at: new Date().toISOString(),
      businessId,
      mode: args.purpose,
      provider: status.provider,
      ok: true,
      promptChars: args.userPrompt.length,
      replyChars: text.length,
    });
    return { mode: "live", text, provider: status.provider };
  } catch (err) {
    const errorMsg = err instanceof Error ? err.message : "AI request failed";
    await logUsage({
      at: new Date().toISOString(),
      businessId,
      mode: args.purpose,
      provider: status.provider,
      ok: false,
      promptChars: args.userPrompt.length,
      replyChars: 0,
      error: errorMsg,
    });
    throw err;
  }
}

export async function generateAiReply(args: {
  // Chat only: "whatsapp" | "support" (the /api/ai/chat route validates
  // this). The wider AiMode ("email" | "social") is for generateAiText
  // usage logging only and never reaches buildSystemPrompt.
  mode: "whatsapp" | "support";
  businessId?: string;
  message: string;
  history?: AiChatMessage[];
}): Promise<AiChatResult> {
  const business: BusinessProfile = getBusiness(args.businessId);
  const history = (args.history ?? []).slice(-10);
  const status = getAiStatus();

  // No key configured: honest error, NEVER a canned demo reply.
  // The API route turns this into HTTP 503 and the chat shows the
  // error instead of pretending an AI answer was generated.
  if (!status.configured) {
    await logUsage({
      at: new Date().toISOString(),
      businessId: business.businessId,
      mode: args.mode,
      provider: "none",
      ok: false,
      promptChars: args.message.length,
      replyChars: 0,
      error: "AI is not configured",
    });
    throw new AiError(
      "not_configured",
      "AI is not set up yet. Please try again later, or contact the team."
    );
  }

  const model = status.model ?? defaultModel(status.provider);
  const systemPrompt = buildSystemPrompt(business, args.mode);
  try {
    const reply =
      status.provider === "gemini"
        ? await callGemini(model, systemPrompt, history, args.message, 8000)
        : await callOpenAI(model, systemPrompt, history, args.message, 8000);
    await logUsage({
      at: new Date().toISOString(),
      businessId: business.businessId,
      mode: args.mode,
      provider: status.provider,
      ok: true,
      promptChars: args.message.length,
      replyChars: reply.length,
    });
    return { mode: "live", reply, provider: status.provider };
  } catch (err) {
    const errorMsg = err instanceof Error ? err.message : "AI request failed";
    await logUsage({
      at: new Date().toISOString(),
      businessId: business.businessId,
      mode: args.mode,
      provider: status.provider,
      ok: false,
      promptChars: args.message.length,
      replyChars: 0,
      error: errorMsg,
    });
    throw err;
  }
}
