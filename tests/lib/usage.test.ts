import { describe, it, expect, vi, beforeEach } from "vitest";

// Create chainable mock that terminates in maybeSingle / async count.
function chainable(terminal: any) {
  const obj: any = {};
  const methods = ["select", "eq", "in", "order", "limit", "gte", "lt", "neq"];
  for (const m of methods) obj[m] = vi.fn(() => obj);
  obj.maybeSingle = vi.fn(async () => terminal.maybeSingle);
  // The "count" path: .from("usage_events").select("id", { count: "exact", head: true }).eq().eq().gte()
  // returns a Promise directly. Make `then` resolve to terminal.count.
  obj.then = (onFulfilled: any) => Promise.resolve(terminal.count).then(onFulfilled);
  return obj;
}

let fromMock = vi.fn();

vi.mock("@/lib/supabase/server", () => ({
  getSupabaseServer: vi.fn(async () => ({ from: fromMock })),
}));

import { canSendPrompt, getUserTierAndCount, recordPrompt } from "@/lib/usage";

describe("getUserTierAndCount", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns 'free' and 0 prompts when no subscription and no events", async () => {
    fromMock
      .mockReturnValueOnce(chainable({ maybeSingle: { data: null, error: null } }))
      .mockReturnValueOnce(chainable({ count: { count: 0, data: null, error: null } }));
    const result = await getUserTierAndCount("user-1");
    expect(result.tier).toBe("free");
    expect(result.promptsUsedToday).toBe(0);
    expect(result.dailyLimit).toBe(5);
  });

  it("returns 'pro' when subscription is active and price is PRO", async () => {
    process.env.STRIPE_PRICE_TEAM_MONTHLY = "price_team_x";
    fromMock
      .mockReturnValueOnce(
        chainable({
          maybeSingle: { data: { status: "active", price_id: "price_pro_x" }, error: null },
        })
      )
      .mockReturnValueOnce(chainable({ count: { count: 0, data: null, error: null } }));
    const result = await getUserTierAndCount("user-2");
    expect(result.tier).toBe("pro");
    expect(result.dailyLimit).toBe(Number.POSITIVE_INFINITY);
  });

  it("returns 'team' when subscription price matches TEAM price", async () => {
    process.env.STRIPE_PRICE_TEAM_MONTHLY = "price_team_x";
    fromMock
      .mockReturnValueOnce(
        chainable({
          maybeSingle: { data: { status: "active", price_id: "price_team_x" }, error: null },
        })
      )
      .mockReturnValueOnce(chainable({ count: { count: 0, data: null, error: null } }));
    const result = await getUserTierAndCount("user-team");
    expect(result.tier).toBe("team");
  });
});

describe("canSendPrompt", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("allows free user under limit (3 used of 5)", async () => {
    fromMock
      .mockReturnValueOnce(chainable({ maybeSingle: { data: null, error: null } }))
      .mockReturnValueOnce(chainable({ count: { count: 2, data: null, error: null } }));
    const result = await canSendPrompt("user-3");
    expect(result.allowed).toBe(true);
    expect(result.remaining).toBe(3);
  });

  it("blocks free user at limit with helpful reason", async () => {
    fromMock
      .mockReturnValueOnce(chainable({ maybeSingle: { data: null, error: null } }))
      .mockReturnValueOnce(chainable({ count: { count: 5, data: null, error: null } }));
    const result = await canSendPrompt("user-4");
    expect(result.allowed).toBe(false);
    expect(result.remaining).toBe(0);
    expect(result.reason).toMatch(/used all 5/);
    expect(result.reason).toMatch(/Pro/);
  });

  it("always allows paid users (no limit)", async () => {
    process.env.STRIPE_PRICE_TEAM_MONTHLY = "price_team_x";
    fromMock
      .mockReturnValueOnce(
        chainable({
          maybeSingle: { data: { status: "active", price_id: "price_pro_x" }, error: null },
        })
      )
      .mockReturnValueOnce(chainable({ count: { count: 999, data: null, error: null } }));
    const result = await canSendPrompt("user-5");
    expect(result.allowed).toBe(true);
    expect(result.remaining).toBe(Number.POSITIVE_INFINITY);
  });
});

describe("recordPrompt", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("inserts a usage_event with the right shape", async () => {
    const insert = vi.fn().mockResolvedValue({ data: null, error: null });
    fromMock.mockReturnValue({ insert });
    await recordPrompt("user-6", { project_id: "proj-1" });
    expect(fromMock).toHaveBeenCalledWith("usage_events");
    expect(insert).toHaveBeenCalledWith({
      user_id: "user-6",
      event_type: "prompt",
      metadata: { project_id: "proj-1" },
    });
  });

  it("uses empty metadata object when none provided", async () => {
    const insert = vi.fn().mockResolvedValue({ data: null, error: null });
    fromMock.mockReturnValue({ insert });
    await recordPrompt("user-7");
    expect(insert).toHaveBeenCalledWith({
      user_id: "user-7",
      event_type: "prompt",
      metadata: {},
    });
  });
});
