/**
 * In-memory per-IP rate limiting for the public enquiry API (Phase 2/5).
 *
 * LIMIT: 5 submissions per IP per 10 minutes. Over the limit the API
 * returns HTTP 429 with a clear message (the form shows it as an error).
 *
 * IMPORTANT LIMITATION: this store lives in the memory of a single
 * server instance. On Vercel serverless, each function instance has its
 * own store, so this is a best-effort, per-instance limit — not a
 * distributed limit. It stops casual abuse and accidental double-clicks
 * from one instance; it is NOT a substitute for Supabase-side or
 * edge-level rate limiting if the site is ever attacked at scale.
 * The duplicate-submission check in the API route (same email + mobile
 * within 10 minutes, checked in Supabase) is the durable protection.
 */

const WINDOW_MS = 10 * 60 * 1000; // 10 minutes
const MAX_REQUESTS = 5;

const buckets = new Map<string, number[]>();

function prune(now: number) {
  for (const [key, timestamps] of buckets) {
    const recent = timestamps.filter((t) => now - t < WINDOW_MS);
    if (recent.length === 0) {
      buckets.delete(key);
    } else {
      buckets.set(key, recent);
    }
  }
  // Bound memory: if the map ever grows very large, drop the oldest half.
  if (buckets.size > 1000) {
    const keys = [...buckets.keys()].slice(0, 500);
    for (const key of keys) buckets.delete(key);
  }
}

/** Returns true when this IP has used up its allowance for this window. */
export function isRateLimited(key: string): boolean {
  const now = Date.now();
  prune(now);
  const timestamps = buckets.get(key) ?? [];
  if (timestamps.length >= MAX_REQUESTS) return true;
  timestamps.push(now);
  buckets.set(key, timestamps);
  return false;
}

/** Best-effort client IP: first entry of x-forwarded-for (set by Vercel). */
export function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  const first = forwarded?.split(",")[0]?.trim();
  if (first) return first;
  return request.headers.get("x-real-ip")?.trim() || "unknown";
}

/** Normalise a mobile number to its last 10 digits for duplicate checks. */
export function normaliseMobile(mobile: string): string {
  const digits = mobile.replace(/\D/g, "");
  return digits.slice(-10);
}
