import { NextResponse } from "next/server";
import { AiError, generateAiReply, type AiChatMessage } from "@/lib/ai";
import { getClientIp, isAiRateLimited } from "@/lib/rate-limit";

function clean(v: unknown): string {
  return typeof v === "string" ? v.trim().replace(/\s+/g, " ") : "";
}

function isValidMode(v: unknown): v is "whatsapp" | "support" {
  return v === "whatsapp" || v === "support";
}

/**
 * POST /api/ai/chat — server-side AI chat for the WhatsApp Assistant
 * and Customer Support demo tabs.
 *
 * Body: { mode: "whatsapp" | "support", businessId?: string,
 *         message: string (≤1000 chars),
 *         history?: [{ role: "user" | "assistant", content: string }] (≤10) }
 *
 * - 10 requests / 10 min per IP (429 beyond).
 * - No key is ever sent to or read from the client.
 * - Live mode only: the reply always comes from a real Gemini/OpenAI
 *   call. There is NO canned fallback reply in this route.
 * - When Gemini is unavailable, slow, rate-limited, or not
 *   configured, this route answers with an honest HTTP 503 error
 *   ({ ok: false, error }) and the chat shows that error instead of
 *   pretending an AI answer was generated.
 */
export async function POST(request: Request) {
  const startedAt = Date.now();
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid request. Please try again." }, { status: 400 });
  }

  if (isAiRateLimited(getClientIp(request))) {
    return NextResponse.json(
      { ok: false, error: "Too many messages right now. Please wait a few minutes and try again." },
      { status: 429 }
    );
  }

  const mode = body.mode;
  if (!isValidMode(mode)) {
    return NextResponse.json({ ok: false, error: "Invalid chat mode." }, { status: 400 });
  }
  const message = clean(body.message);
  if (message.length < 1 || message.length > 1000) {
    return NextResponse.json(
      { ok: false, error: "Please type a message of up to 1,000 characters." },
      { status: 400 }
    );
  }
  const businessId = typeof body.businessId === "string" ? body.businessId.trim().slice(0, 64) : "gserv-ai";

  const history: AiChatMessage[] = [];
  if (Array.isArray(body.history)) {
    for (const item of body.history.slice(-10)) {
      if (
        item &&
        typeof item === "object" &&
        (item.role === "user" || item.role === "assistant") &&
        typeof item.content === "string"
      ) {
        const content = clean(item.content);
        if (content) history.push({ role: item.role, content: content.slice(0, 1000) });
      }
    }
  }

  try {
    const result = await generateAiReply({ mode, businessId, message, history });
    console.log("GServ AI chat", {
      mode,
      provider: result.provider,
      replyMode: result.mode,
      durationMs: Date.now() - startedAt,
    });
    return NextResponse.json({ ok: true, mode: result.mode, reply: result.reply, provider: result.provider });
  } catch (err) {
    // Honest error, never a canned reply. Map the classified AiError
    // to a user-facing message; unknown errors get the generic 503.
    if (err instanceof AiError) {
      console.error("GServ AI chat failed", { kind: err.kind, providerStatus: err.providerStatus });
      return NextResponse.json(
        { ok: false, error: err.message, code: err.kind },
        { status: 503 }
      );
    }
    console.error("GServ AI chat failed", err instanceof Error ? err.message : err);
    return NextResponse.json(
      { ok: false, error: "The AI service is unavailable right now. Please try again in a few minutes.", code: "unavailable" },
      { status: 503 }
    );
  }
}
