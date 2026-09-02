/**
 * Simple in-memory rate limiter.
 * Production note: this is per-instance. For multi-region deploys,
 * swap to Upstash Redis (or Vercel KV) for shared state.
 *
 * Defaults: 30 requests / 60s window per IP.
 */
type Bucket = { count: number; resetAt: number };
const buckets = new Map<string, Bucket>();

export interface RateLimitConfig {
  limit: number; // max requests
  windowMs: number; // window length
}

export interface RateLimitResult {
  ok: boolean;
  remaining: number;
  resetAt: number;
  retryAfterSec: number;
}

const DEFAULTS: RateLimitConfig = {
  limit: 30,
  windowMs: 60_000,
};

// Garbage collect expired entries every ~100 calls
let gcCounter = 0;
function gc(now: number) {
  if (++gcCounter % 100 !== 0) return;
  for (const [k, b] of buckets) {
    if (b.resetAt < now) buckets.delete(k);
  }
}

export function rateLimit(key: string, config: Partial<RateLimitConfig> = {}): RateLimitResult {
  const { limit, windowMs } = { ...DEFAULTS, ...config };
  const now = Date.now();
  const bucket = buckets.get(key);
  if (!bucket || bucket.resetAt < now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    gc(now);
    return { ok: true, remaining: limit - 1, resetAt: now + windowMs, retryAfterSec: 0 };
  }
  if (bucket.count >= limit) {
    return {
      ok: false,
      remaining: 0,
      resetAt: bucket.resetAt,
      retryAfterSec: Math.ceil((bucket.resetAt - now) / 1000),
    };
  }
  bucket.count++;
  return {
    ok: true,
    remaining: limit - bucket.count,
    resetAt: bucket.resetAt,
    retryAfterSec: 0,
  };
}

export function clientKey(req: Request): string {
  // x-forwarded-for (Vercel sets this) > x-real-ip > remote
  const fwd = req.headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0].trim();
  const real = req.headers.get("x-real-ip");
  if (real) return real;
  return "unknown";
}
