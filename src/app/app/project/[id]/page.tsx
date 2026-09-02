import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { getSupabaseServer } from "@/lib/supabase/server";
import { DashboardHeader } from "@/components/dashboard/header";
import { ChatClient } from "./chat-client";
import { ArrowLeft, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";

export default async function ProjectPage({
  params: paramsPromise,
}: {
  params: Promise<{ id: string }>;
}) {
  const params = await paramsPromise;
  const supabase = await getSupabaseServer();
  if (!supabase) redirect("/login?next=/app");
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect(`/login?next=/app/project/${params.id}`);

  // Fetch project + ensure it belongs to a workspace the user owns
  const { data: project } = await supabase
    .from("projects")
    .select("id, name, description, workspace_id, workspaces!inner(id, name, owner_id)")
    .eq("id", params.id)
    .single();
  if (!project || (project as any).workspaces.owner_id !== user.id) notFound();

  const { data: messages } = await supabase
    .from("messages")
    .select("id, role, content, created_at")
    .eq("project_id", project.id)
    .order("created_at", { ascending: true });

  return (
    <>
      <DashboardHeader />
      <main className="container py-6 h-[calc(100vh-3.5rem)] flex flex-col">
        <div className="flex items-center justify-between mb-4">
          <div>
            <Link
              href={`/app/workspace/${(project as any).workspace_id}`}
              className="text-sm text-muted-fg hover:text-fg inline-flex items-center gap-1"
            >
              <ArrowLeft className="h-3 w-3" /> {(project as any).workspaces.name}
            </Link>
            <h1 className="text-2xl font-bold mt-1">{project.name}</h1>
          </div>
          <form action="/api/projects/delete" method="post">
            <input type="hidden" name="id" value={project.id} />
            <Button variant="ghost" type="submit" aria-label="Delete project">
              <Trash2 className="h-4 w-4" />
            </Button>
          </form>
        </div>
        <ChatClient
          projectId={project.id}
          initialMessages={(messages ?? []).map((m) => ({
            id: m.id,
            role: m.role as "user" | "assistant" | "system",
            content: m.content,
            createdAt: m.created_at,
          }))}
        />
      </main>
    </>
  );
}
