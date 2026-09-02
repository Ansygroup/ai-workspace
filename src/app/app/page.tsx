import { redirect } from "next/navigation";
import { getSupabaseServer } from "@/lib/supabase/server";
import { DashboardHeader } from "@/components/dashboard/header";
import { Card, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import Link from "next/link";
import { Plus, MessageSquare, Folder, Sparkles } from "lucide-react";
import { getUserTierAndCount, FREE_TIER_DAILY_PROMPTS } from "@/lib/usage";

export const metadata = { title: "Dashboard" };

export default async function DashboardHome() {
  const supabase = await getSupabaseServer();
  if (!supabase) {
    return (
      <>
        <DashboardHeader />
        <main className="container py-16">
          <Card>
            <CardHeader>
              <CardTitle>Supabase not configured</CardTitle>
              <CardDescription>
                Set NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY, and
                SUPABASE_SERVICE_ROLE_KEY in <code>.env.local</code>, then restart the dev server.
              </CardDescription>
            </CardHeader>
          </Card>
        </main>
      </>
    );
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/app");

  const { data: workspaces } = await supabase
    .from("workspaces")
    .select("id, name, description, projects(id)")
    .eq("owner_id", user.id)
    .order("created_at", { ascending: false });

  const { tier, promptsUsedToday, dailyLimit } = await getUserTierAndCount(user.id);
  const limitDisplay = tier === "free" ? dailyLimit : "∞";
  const limitClass =
    tier === "free" && promptsUsedToday >= FREE_TIER_DAILY_PROMPTS ? "badge-warn" : "badge-accent";

  return (
    <>
      <DashboardHeader />
      <main className="container py-8">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold">Welcome back</h1>
            <p className="text-muted-fg">Pick up where you left off, or start something new.</p>
          </div>
          <form action="/api/workspaces" method="post">
            <Button type="submit">
              <Plus className="h-4 w-4" />
              New workspace
            </Button>
          </form>
        </div>

        <div className="grid gap-4 sm:grid-cols-3 mb-8">
          <Card>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-fg">Plan</p>
                <p className="text-2xl font-semibold capitalize">{tier}</p>
              </div>
              <Sparkles className="h-8 w-8 text-accent" />
            </div>
            {tier === "free" && (
              <Link
                href="/pricing"
                className="text-sm text-accent hover:underline mt-2 inline-block"
              >
                Upgrade to Pro →
              </Link>
            )}
          </Card>
          <Card>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-fg">Prompts today</p>
                <p className="text-2xl font-semibold">
                  {promptsUsedToday}{" "}
                  <span className="text-muted-fg text-base">/ {limitDisplay}</span>
                </p>
              </div>
              <Badge className={limitClass}>{tier === "free" ? "Free" : "Unlimited"}</Badge>
            </div>
          </Card>
          <Card>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-fg">Workspaces</p>
                <p className="text-2xl font-semibold">{workspaces?.length ?? 0}</p>
              </div>
              <Folder className="h-8 w-8 text-muted-fg" />
            </div>
          </Card>
        </div>

        <h2 className="text-lg font-semibold mb-4">Your workspaces</h2>
        {workspaces && workspaces.length > 0 ? (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {workspaces.map((ws) => (
              <Link key={ws.id} href={`/app/workspace/${ws.id}`}>
                <Card className="card-hover h-full">
                  <div className="flex items-start justify-between">
                    <div>
                      <h3 className="font-semibold">{ws.name}</h3>
                      {ws.description && (
                        <p className="text-sm text-muted-fg mt-1 line-clamp-2">{ws.description}</p>
                      )}
                    </div>
                    <MessageSquare className="h-4 w-4 text-muted-fg shrink-0" />
                  </div>
                  <p className="text-xs text-muted-fg mt-4">
                    {(ws as any).projects?.length ?? 0} project(s)
                  </p>
                </Card>
              </Link>
            ))}
          </div>
        ) : (
          <Card>
            <CardHeader>
              <CardTitle>No workspaces yet</CardTitle>
              <CardDescription>
                Create your first workspace to start chatting with AI.
              </CardDescription>
            </CardHeader>
            <form action="/api/workspaces" method="post" className="mt-4">
              <Button type="submit">
                <Plus className="h-4 w-4" /> Create workspace
              </Button>
            </form>
          </Card>
        )}
      </main>
    </>
  );
}
