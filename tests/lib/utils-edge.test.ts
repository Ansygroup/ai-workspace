import { describe, it, expect } from "vitest";
import { cn } from "@/lib/utils";

describe("cn (edge cases)", () => {
  it("returns empty string for no args", () => {
    expect(cn()).toBe("");
  });

  it("handles arrays", () => {
    expect(cn(["foo", "bar"])).toBe("foo bar");
  });

  it("handles objects (clsx syntax)", () => {
    expect(cn({ foo: true, bar: false, baz: true })).toBe("foo baz");
  });

  it("handles nested arrays", () => {
    expect(cn("a", ["b", ["c", "d"]])).toBe("a b c d");
  });

  it("preserves last conflicting Tailwind class", () => {
    expect(cn("p-2", "p-4", "p-1")).toBe("p-1");
  });
});
