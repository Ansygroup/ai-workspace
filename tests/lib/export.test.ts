import { describe, it, expect } from "vitest";
import { exportAsMarkdown, exportAsJSON, exportProject } from "@/lib/export";

describe("exportAsMarkdown", () => {
  it("includes project metadata header", () => {
    const md = exportAsMarkdown(
      {
        name: "My Project",
        description: "Test",
        workspace: { name: "WS1" },
        created_at: "2026-09-01",
      },
      []
    );
    expect(md).toMatch(/^# My Project/);
    expect(md).toMatch(/Workspace:\*\* WS1/);
    expect(md).toMatch(/Description:\*\* Test/);
    expect(md).toMatch(/Created:\*\*/);
  });

  it("renders user and assistant messages with labels", () => {
    const md = exportAsMarkdown({ name: "P" }, [
      { role: "user", content: "Hello", created_at: "2026-09-01T00:00:00Z" },
      { role: "assistant", content: "Hi there", created_at: "2026-09-01T00:00:05Z" },
    ]);
    expect(md).toMatch(/## User/);
    expect(md).toMatch(/Hello/);
    expect(md).toMatch(/## Assistant/);
    expect(md).toMatch(/Hi there/);
  });

  it("escapes HTML in user content", () => {
    const md = exportAsMarkdown({ name: "P" }, [
      { role: "user", content: "<script>alert(1)</script>" },
    ]);
    expect(md).toContain("&lt;script&gt;");
    expect(md).not.toContain("<script>");
  });

  it("does not escape assistant content (so markdown renders)", () => {
    const md = exportAsMarkdown({ name: "P" }, [
      { role: "assistant", content: "```js\nconst x = 1;\n```" },
    ]);
    expect(md).toContain("```js");
  });

  it("handles empty project (no messages)", () => {
    const md = exportAsMarkdown({ name: "Empty" }, []);
    expect(md).toMatch(/^# Empty/);
  });

  it("handles system role", () => {
    const md = exportAsMarkdown({ name: "P" }, [{ role: "system", content: "Note here" }]);
    expect(md).toMatch(/## System/);
    expect(md).toContain("Note here");
  });
});

describe("exportAsJSON", () => {
  it("produces parseable JSON with metadata", () => {
    const json = exportAsJSON({ name: "P", description: "D", created_at: "2026-09-01" }, [
      { role: "user", content: "hi", created_at: "2026-09-01T00:00:00Z" },
    ]);
    const parsed = JSON.parse(json);
    expect(parsed.project.name).toBe("P");
    expect(parsed.project.description).toBe("D");
    expect(parsed.message_count).toBe(1);
    expect(parsed.messages).toHaveLength(1);
    expect(parsed.messages[0].content).toBe("hi");
    expect(parsed.exported_at).toBeDefined();
  });

  it("handles empty messages", () => {
    const json = exportAsJSON({ name: "Empty" }, []);
    const parsed = JSON.parse(json);
    expect(parsed.message_count).toBe(0);
    expect(parsed.messages).toEqual([]);
  });
});

describe("exportProject", () => {
  it("returns correct mime for markdown", () => {
    const r = exportProject("markdown", { name: "My Project" }, []);
    expect(r.mime).toBe("text/markdown; charset=utf-8");
    expect(r.filename).toMatch(/\.md$/);
    expect(r.filename).toBe("my-project.md");
  });

  it("returns correct mime for json", () => {
    const r = exportProject("json", { name: "My Project" }, []);
    expect(r.mime).toBe("application/json; charset=utf-8");
    expect(r.filename).toMatch(/\.json$/);
  });

  it("sanitizes filename (special chars → hyphens)", () => {
    const r = exportProject("markdown", { name: "Hello World! @#$" }, []);
    expect(r.filename).toBe("hello-world.md");
  });

  it("falls back to 'project' for empty names", () => {
    const r = exportProject("markdown", { name: "" }, []);
    expect(r.filename).toBe("project.md");
  });

  it("caps filename at 40 chars", () => {
    const r = exportProject("markdown", { name: "a".repeat(100) }, []);
    expect(r.filename.length).toBeLessThanOrEqual("a".repeat(40).length + ".md".length);
  });
});
