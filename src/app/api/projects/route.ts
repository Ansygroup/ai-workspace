import { NextResponse, type NextRequest } from "next/server";
import { getSupabaseServer } from "@/lib/supabase/server";

export async function POST(req: NextRequest) {
  const supabase = await getSupabaseServer();
  if (!supabase) return NextResponse.json({ error: "Not configured" }, { status: 503 });
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.redirect(new URL("/login", req.url), { status: 303 });

  const form = await req.formData();
  const workspace_id = form.get("workspace_id") as string | null;
  let name = (form.get("name") as string) || "New project";
  if (!workspace_id) return NextResponse.json({ error: "Missing workspace_id" }, { status: 400 });

  // RLS: ensure the user owns the workspace
  const { data: ws } = await supabase
    .from("workspaces")
    .select("id")
    .eq("id", workspace_id)
    .eq("owner_id", user.id)
    .single();
  if (!ws) return NextResponse.json({ error: "Workspace not found" }, { status: 404 });

  const { data, error } = await supabase
    .from("projects")
    .insert({ workspace_id: ws.id, name })
    .select("id")
    .single();
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.redirect(new URL(`/app/project/${data.id}`, req.url), { status: 303 });
}
