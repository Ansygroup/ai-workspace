/**
 * Project export — converts a project + its messages to markdown or JSON.
 * Pure function, no DB calls; caller fetches the data.
 */

export type ExportFormat = "markdown" | "json";

export interface ExportMessage {
  role: "user" | "assistant" | "system";
  content: string;
  created_at?: string;
}

export interface ExportProject {
  name: string;
  description?: string | null;
  created_at?: string;
  updated_at?: string;
  workspace?: { name: string };
}

function escapeMarkdown(s: string): string {
  // Don't escape inside code blocks; we don't try to detect them.
  // Just escape the common offenders in prose.
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function formatTimestamp(iso?: string): string {
  if (!iso) return "unknown";
  return new Date(iso).toLocaleString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function exportAsMarkdown(project: ExportProject, messages: ExportMessage[]): string {
  const lines: string[] = [];
  lines.push(`# ${project.name}`);
  lines.push("");
  if (project.workspace?.name) {
    lines.push(`**Workspace:** ${project.workspace.name}  `);
  }
  if (project.description) {
    lines.push(`**Description:** ${project.description}  `);
  }
  lines.push(`**Created:** ${formatTimestamp(project.created_at)}  `);
  lines.push(`**Exported:** ${formatTimestamp(new Date().toISOString())}`);
  lines.push("");
  lines.push("---");
  lines.push("");

  for (const m of messages) {
    const label = m.role === "user" ? "User" : m.role === "assistant" ? "Assistant" : "System";
    lines.push(`## ${label}`);
    lines.push("");
    lines.push(m.role === "user" ? escapeMarkdown(m.content) : m.content);
    lines.push("");
  }

  return lines.join("\n");
}

export function exportAsJSON(project: ExportProject, messages: ExportMessage[]): string {
  return JSON.stringify(
    {
      project: {
        name: project.name,
        description: project.description,
        created_at: project.created_at,
        updated_at: project.updated_at,
        workspace: project.workspace?.name,
      },
      exported_at: new Date().toISOString(),
      message_count: messages.length,
      messages: messages.map((m) => ({
        role: m.role,
        content: m.content,
        created_at: m.created_at,
      })),
    },
    null,
    2
  );
}

export function exportProject(
  format: ExportFormat,
  project: ExportProject,
  messages: ExportMessage[]
): { content: string; mime: string; filename: string } {
  const slug =
    project.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 40) || "project";

  if (format === "json") {
    return {
      content: exportAsJSON(project, messages),
      mime: "application/json; charset=utf-8",
      filename: `${slug}.json`,
    };
  }
  return {
    content: exportAsMarkdown(project, messages),
    mime: "text/markdown; charset=utf-8",
    filename: `${slug}.md`,
  };
}
