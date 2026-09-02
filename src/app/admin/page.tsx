import { redirect } from "next/navigation";
import { getSupabaseAdmin } from "@/lib/supabase/server";
import { isAdminEmail } from "@/lib/env";
import { DashboardHeader } from "@/components/dashboard/header";
import { Card, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { formatRelative } from "@/lib/utils";
import { UsageChart } from "@/components/admin/usage-chart";

export const metadata = { title: "Admin" };
export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const supabase = getSupabaseAdmin();
  if (!supabase) {
    return (
      <main className="container py-16">
        <Card>
          <CardHeader>
            <CardTitle>Supabase not configured</CardTitle>
          </CardHeader>
        </Card>
      </main>
    );
  }
  const {
    data: { user },
  } = await supabase.auth.getUser();
  // (Middleware already guards; double-check here)
  if (!user || !isAdminEmail(user.email ?? null)) redirect("/app");

  const { count: userCount } = await supabase
    .from("profiles")
    .select("id", { count: "exact", head: true });
  const { count: wsCount } = await supabase
    .from("workspaces")
    .select("id", { count: "exact", head: true });
  const { count: msgCount } = await supabase
    .from("messages")
    .select("id", { count: "exact", head: true });
  const { data: recent } = await supabase
    .from("profiles")
    .select("id, email, created_at")
    .order("created_at", { ascending: false })
    .limit(10);

  const { data: subs } = await supabase
    .from("subscriptions")
    .select("id, user_id, status, current_period_end")
    .in("status", ["active", "trialing"])
    .order("current_period_end", { ascending: false })
    .limit(20);

  return (
    <>
      <DashboardHeader />
      <main className="container py-8">
        <h1 className="text-3xl font-bold mb-8">Admin</h1>
        <div className="grid gap-4 sm:grid-cols-3 mb-8">
          <Card>
            <div>
              <p className="text-sm text-muted-fg">Users</p>
              <p className="text-2xl font-semibold">{userCount ?? 0}</p>
            </div>
          </Card>
          <Card>
            <div>
              <p className="text-sm text-muted-fg">Workspaces</p>
              <p className="text-2xl font-semibold">{wsCount ?? 0}</p>
            </div>
          </Card>
          <Card>
            <div>
              <p className="text-sm text-muted-fg">Messages</p>
              <p className="text-2xl font-semibold">{msgCount ?? 0}</p>
            </div>
          </Card>
        </div>

        <div className="mb-8">
          <UsageChart />
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Recent signups</CardTitle>
            </CardHeader>
            <ul className="space-y-2 text-sm">
              {recent?.map((u) => (
                <li key={u.id} className="flex justify-between">
                  <span className="truncate">{u.email}</span>
                  <span className="text-muted-fg">{formatRelative(u.created_at)}</span>
                </li>
              ))}
              {!recent?.length && <li className="text-muted-fg">None yet.</li>}
            </ul>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Active subscriptions</CardTitle>
            </CardHeader>
            <ul className="space-y-2 text-sm">
              {subs?.map((s) => (
                <li key={s.id} className="flex justify-between">
                  <span className="truncate">{s.user_id.slice(0, 8)}…</span>
                  <span className="text-muted-fg">
                    {s.status} →{" "}
                    {s.current_period_end
                      ? new Date(s.current_period_end).toLocaleDateString()
                      : "—"}
                  </span>
                </li>
              ))}
              {!subs?.length && <li className="text-muted-fg">None yet.</li>}
            </ul>
          </Card>
        </div>
      </main>
    </>
  );
}
