/**
 * GET /api/projects/[id]/export?format=markdown|json
 * Streams the project + messages as a downloadable file.
 */
import { NextResponse, type NextRequest } from "next/server";
import { getSupabaseServer } from "@/lib/supabase/server";
import { exportProject } from "@/lib/export";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await getSupabaseServer();
  if (!supabase) {
    return NextResponse.json({ error: "Auth not configured" }, { status: 503 });
  }
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const format = (req.nextUrl.searchParams.get("format") || "markdown") as "markdown" | "json";
  if (format !== "markdown" && format !== "json") {
    return NextResponse.json({ error: "format must be 'markdown' or 'json'" }, { status: 400 });
  }

  // Fetch project + verify access (RLS also enforces)
  const { data: project } = await supabase
    .from("projects")
    .select("id, name, description, created_at, updated_at, workspaces!inner(name, owner_id)")
    .eq("id", id)
    .single();
  if (!project) {
    return NextResponse.json({ error: "Project not found" }, { status: 404 });
  }

  const { data: messages } = await supabase
    .from("messages")
    .select("role, content, created_at")
    .eq("project_id", id)
    .order("created_at", { ascending: true });

  const result = exportProject(
    format,
    {
      name: project.name,
      description: project.description,
      created_at: project.created_at,
      updated_at: project.updated_at,
      workspace: { name: (project as any).workspaces?.name },
    },
    messages ?? []
  );

  return new Response(result.content, {
    headers: {
      "Content-Type": result.mime,
      "Content-Disposition": `attachment; filename="${result.filename}"`,
      "Cache-Control": "no-store",
    },
  });
}
