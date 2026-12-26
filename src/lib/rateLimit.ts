/**
 * Minimal per-IP in-memory rate limiter for the public API routes.
 * Protects the routes that proxy Horizon/FX from abuse without a
 * datastore dependency. Suitable for single-instance deployments;
 * swap for Redis/Upstash when scaling horizontally.
 */

const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX = 60;
const hits = new Map<string, number[]>();

export function checkRateLimit(key: string, now: number = Date.now()): boolean {
  const recent = (hits.get(key) ?? []).filter((t) => now - t < RATE_LIMIT_WINDOW_MS);
  if (recent.length >= RATE_LIMIT_MAX) {
    hits.set(key, recent);
    return false;
  }
  recent.push(now);
  hits.set(key, recent);
  return true;
}

export function rateLimitKeyFromRequest(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  return forwarded?.split(",")[0]?.trim() || "unknown";
}

/** Test helper: clears all limiter state. */
export function resetRateLimits(): void {
  hits.clear();
}
