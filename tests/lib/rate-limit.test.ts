import { describe, it, expect, beforeEach } from "vitest";
import { rateLimit, clientKey } from "@/lib/rate-limit";

describe("rateLimit", () => {
  beforeEach(() => {
    // Module-level Map persists across tests; use unique keys.
  });

  it("allows requests under the limit", () => {
    const r1 = rateLimit("test:user1", { limit: 3, windowMs: 60_000 });
    expect(r1.ok).toBe(true);
    expect(r1.remaining).toBe(2);
    const r2 = rateLimit("test:user1", { limit: 3, windowMs: 60_000 });
    expect(r2.ok).toBe(true);
    expect(r2.remaining).toBe(1);
    const r3 = rateLimit("test:user1", { limit: 3, windowMs: 60_000 });
    expect(r3.ok).toBe(true);
    expect(r3.remaining).toBe(0);
  });

  it("blocks the request that hits the limit", () => {
    const k = "test:user2";
    rateLimit(k, { limit: 2, windowMs: 60_000 });
    rateLimit(k, { limit: 2, windowMs: 60_000 });
    const r = rateLimit(k, { limit: 2, windowMs: 60_000 });
    expect(r.ok).toBe(false);
    expect(r.remaining).toBe(0);
    expect(r.retryAfterSec).toBeGreaterThan(0);
  });

  it("isolates different keys", () => {
    rateLimit("test:user3", { limit: 1, windowMs: 60_000 });
    const r = rateLimit("test:user4", { limit: 1, windowMs: 60_000 });
    expect(r.ok).toBe(true);
  });

  it("resets after window expires (small window for test)", async () => {
    const k = "test:user5";
    rateLimit(k, { limit: 1, windowMs: 50 });
    const blocked = rateLimit(k, { limit: 1, windowMs: 50 });
    expect(blocked.ok).toBe(false);
    // wait > window
    await new Promise((r) => setTimeout(r, 70));
    const afterReset = rateLimit(k, { limit: 1, windowMs: 50 });
    expect(afterReset.ok).toBe(true);
  });

  it("uses defaults when no config provided", () => {
    const r = rateLimit("test:defaults");
    expect(r.ok).toBe(true);
    expect(r.remaining).toBe(29); // 30 - 1
  });
});

describe("clientKey", () => {
  function makeReq(headers: Record<string, string>): Request {
    return new Request("http://localhost/", { headers });
  }

  it("returns first x-forwarded-for when present", () => {
    const req = makeReq({ "x-forwarded-for": "1.2.3.4, 5.6.7.8" });
    expect(clientKey(req)).toBe("1.2.3.4");
  });

  it("returns x-real-ip when no x-forwarded-for", () => {
    const req = makeReq({ "x-real-ip": "9.9.9.9" });
    expect(clientKey(req)).toBe("9.9.9.9");
  });

  it("returns 'unknown' when no IP headers", () => {
    const req = makeReq({});
    expect(clientKey(req)).toBe("unknown");
  });

  it("trims whitespace from x-forwarded-for", () => {
    const req = makeReq({ "x-forwarded-for": "  1.1.1.1  , 2.2.2.2  " });
    expect(clientKey(req)).toBe("1.1.1.1");
  });
});
