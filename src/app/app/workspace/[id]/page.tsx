import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { getSupabaseServer } from "@/lib/supabase/server";
import { DashboardHeader } from "@/components/dashboard/header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Plus, ArrowLeft, Trash2 } from "lucide-react";
import { formatRelative } from "@/lib/utils";

export default async function WorkspacePage({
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
  if (!user) redirect(`/login?next=/app/workspace/${params.id}`);

  const { data: ws } = await supabase
    .from("workspaces")
    .select("id, name, description")
    .eq("id", params.id)
    .eq("owner_id", user.id)
    .single();
  if (!ws) notFound();

  const { data: projects } = await supabase
    .from("projects")
    .select("id, name, description, updated_at, messages(id)")
    .eq("workspace_id", params.id)
    .order("updated_at", { ascending: false });

  return (
    <>
      <DashboardHeader />
      <main className="container py-8">
        <Link
          href="/app"
          className="text-sm text-muted-fg hover:text-fg inline-flex items-center gap-1 mb-4"
        >
          <ArrowLeft className="h-3 w-3" /> Dashboard
        </Link>
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold">{ws.name}</h1>
            {ws.description && <p className="text-muted-fg mt-1">{ws.description}</p>}
          </div>
          <div className="flex gap-2">
            <form action="/api/workspaces/delete" method="post">
              <input type="hidden" name="id" value={ws.id} />
              <Button variant="ghost" type="submit" aria-label="Delete workspace">
                <Trash2 className="h-4 w-4" />
              </Button>
            </form>
            <form action="/api/projects" method="post">
              <input type="hidden" name="workspace_id" value={ws.id} />
              <Button type="submit">
                <Plus className="h-4 w-4" /> New project
              </Button>
            </form>
          </div>
        </div>

        {projects && projects.length > 0 ? (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {projects.map((p) => (
              <Link key={p.id} href={`/app/project/${p.id}`}>
                <Card className="card-hover h-full">
                  <h3 className="font-semibold">{p.name}</h3>
                  {p.description && (
                    <p className="text-sm text-muted-fg mt-1 line-clamp-2">{p.description}</p>
                  )}
                  <div className="flex items-center justify-between mt-4 text-xs text-muted-fg">
                    <span>{(p as any).messages?.length ?? 0} messages</span>
                    <span>{formatRelative(p.updated_at)}</span>
                  </div>
                </Card>
              </Link>
            ))}
          </div>
        ) : (
          <Card>
            <h3 className="font-semibold">No projects yet</h3>
            <p className="text-sm text-muted-fg mt-1">
              Create your first project to start chatting.
            </p>
          </Card>
        )}
      </main>
    </>
  );
}
