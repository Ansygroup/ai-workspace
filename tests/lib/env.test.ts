import { describe, it, expect } from "vitest";
import {
  env,
  isAdminEmail,
  isSupabaseConfigured,
  isStripeConfigured,
  isAIConfigured,
  FREE_TIER_DAILY_PROMPTS,
} from "@/lib/env";

describe("env", () => {
  it("parses all env vars correctly", () => {
    expect(env.NEXT_PUBLIC_APP_URL).toBe("http://localhost:3000");
    expect(env.NEXT_PUBLIC_APP_NAME).toBe("AI Workspace");
    expect(env.OPENAI_MODEL).toBe("gpt-4o-mini");
  });

  it("detects Supabase configuration", () => {
    expect(isSupabaseConfigured).toBe(true);
  });

  it("detects Stripe configuration", () => {
    expect(isStripeConfigured).toBe(true);
  });

  it("detects AI configuration when OPENAI_API_KEY is set", () => {
    expect(isAIConfigured).toBe(true);
  });
});

describe("isAdminEmail", () => {
  it("accepts emails in ADMIN_EMAILS (case-insensitive)", () => {
    expect(isAdminEmail("admin@example.com")).toBe(true);
    expect(isAdminEmail("ADMIN@EXAMPLE.COM")).toBe(true);
    expect(isAdminEmail("Owner@Example.com")).toBe(true);
  });

  it("rejects emails not in ADMIN_EMAILS", () => {
    expect(isAdminEmail("hacker@evil.com")).toBe(false);
  });

  it("rejects null/empty", () => {
    expect(isAdminEmail(null)).toBe(false);
    expect(isAdminEmail(undefined)).toBe(false);
    expect(isAdminEmail("")).toBe(false);
  });
});

describe("FREE_TIER_DAILY_PROMPTS", () => {
  it("is 5 by default", () => {
    expect(FREE_TIER_DAILY_PROMPTS).toBe(5);
  });

  it("is a positive number", () => {
    expect(FREE_TIER_DAILY_PROMPTS).toBeGreaterThan(0);
  });
});
