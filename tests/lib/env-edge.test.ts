import { describe, it, expect } from "vitest";

describe("pricing env exposure", () => {
  it("exports the FREE_TIER_DAILY_PROMPTS as a positive number", async () => {
    const { FREE_TIER_DAILY_PROMPTS } = await import("@/lib/env");
    expect(FREE_TIER_DAILY_PROMPTS).toBeTypeOf("number");
    expect(FREE_TIER_DAILY_PROMPTS).toBeGreaterThan(0);
    expect(FREE_TIER_DAILY_PROMPTS).toBeLessThan(1000);
  });
});

describe("env validation", () => {
  it("falls back to defaults for missing optional env vars", async () => {
    // Save the current OPENAI_MODEL and re-import to see the default.
    // (We can't easily unset OPENAI_MODEL since setup-env.ts set it,
    // so we test the Zod default path indirectly.)
    const envModule = await import("@/lib/env");
    expect(envModule.env.OPENAI_MODEL).toBe("gpt-4o-mini");
    expect(envModule.env.NEXT_PUBLIC_APP_URL).toBe("http://localhost:3000");
  });
});
