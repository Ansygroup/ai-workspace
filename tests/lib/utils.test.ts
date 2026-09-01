import { describe, it, expect } from "vitest";
import { cn, formatDate, formatRelative, truncate, slugify } from "@/lib/utils";

describe("cn", () => {
  it("merges class names", () => {
    expect(cn("foo", "bar")).toBe("foo bar");
  });

  it("removes falsy values", () => {
    expect(cn("foo", false, null, undefined, "bar")).toBe("foo bar");
  });

  it("dedupes Tailwind conflicts (tailwind-merge)", () => {
    expect(cn("px-2", "px-4")).toBe("px-4");
    expect(cn("text-red-500", "text-blue-500")).toBe("text-blue-500");
  });
});

describe("formatDate", () => {
  it("formats ISO string", () => {
    const out = formatDate("2026-09-01T00:00:00Z");
    expect(out).toMatch(/Sep/);
    expect(out).toMatch(/2026/);
  });
});

describe("formatRelative", () => {
  it("returns 'just now' for <1min", () => {
    expect(formatRelative(new Date())).toBe("just now");
  });

  it("returns minutes for <1hr", () => {
    const five = new Date(Date.now() - 5 * 60_000);
    expect(formatRelative(five)).toBe("5m ago");
  });

  it("returns hours for <24h", () => {
    const three_hours = new Date(Date.now() - 3 * 60 * 60_000);
    expect(formatRelative(three_hours)).toBe("3h ago");
  });

  it("returns days for <30d", () => {
    const two_days = new Date(Date.now() - 2 * 24 * 60 * 60_000);
    expect(formatRelative(two_days)).toBe("2d ago");
  });
});

describe("truncate", () => {
  it("returns short strings unchanged", () => {
    expect(truncate("hi", 10)).toBe("hi");
  });

  it("truncates with ellipsis", () => {
    const out = truncate("a long string here", 5);
    expect(out.length).toBe(5);
    expect(out.endsWith("…")).toBe(true);
  });
});

describe("slugify", () => {
  it("lowercases and replaces spaces with hyphens", () => {
    expect(slugify("Hello World")).toBe("hello-world");
  });

  it("strips special characters", () => {
    expect(slugify("foo!@#bar$%baz")).toBe("foo-bar-baz");
  });

  it("collapses multiple hyphens", () => {
    expect(slugify("foo   bar")).toBe("foo-bar");
  });

  it("trims leading/trailing hyphens", () => {
    expect(slugify("---foo bar---")).toBe("foo-bar");
  });

  it("caps length", () => {
    const out = slugify("a".repeat(100));
    expect(out.length).toBeLessThanOrEqual(60);
  });
});
