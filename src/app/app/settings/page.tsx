import { redirect } from "next/navigation";
import { getSupabaseServer } from "@/lib/supabase/server";
import { DashboardHeader } from "@/components/dashboard/header";
import { Card, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { isStripeConfigured } from "@/lib/env";
import Link from "next/link";

export const metadata = { title: "Settings" };

export default async function SettingsPage() {
  const supabase = await getSupabaseServer();
  if (!supabase) redirect("/login?next=/app/settings");
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/app/settings");

  const { data: sub } = await supabase
    .from("subscriptions")
    .select("status, price_id, current_period_end, cancel_at_period_end")
    .eq("user_id", user.id)
    .in("status", ["active", "trialing", "past_due"])
    .order("current_period_end", { ascending: false })
    .limit(1)
    .maybeSingle();

  return (
    <>
      <DashboardHeader />
      <main className="container py-8 max-w-2xl">
        <h1 className="text-3xl font-bold mb-8">Settings</h1>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Account</CardTitle>
              <CardDescription>{user.email}</CardDescription>
            </CardHeader>
            <form action="/api/auth/logout" method="post" className="mt-4">
              <Button type="submit" variant="secondary">
                Sign out
              </Button>
            </form>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Plan</CardTitle>
              <CardDescription>Manage your subscription.</CardDescription>
            </CardHeader>
            <div className="mt-4 flex items-center justify-between">
              <div>
                {sub ? (
                  <>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold capitalize">
                        {sub.price_id === process.env.STRIPE_PRICE_TEAM_MONTHLY ? "Team" : "Pro"}
                      </span>
                      <Badge variant={sub.status === "active" ? "success" : "warn"}>
                        {sub.status}
                      </Badge>
                    </div>
                    {sub.current_period_end && (
                      <p className="text-sm text-muted-fg mt-1">
                        {sub.cancel_at_period_end ? "Cancels" : "Renews"} on{" "}
                        {new Date(sub.current_period_end).toLocaleDateString()}
                      </p>
                    )}
                  </>
                ) : (
                  <>
                    <span className="font-semibold">Free</span>
                    <p className="text-sm text-muted-fg mt-1">5 prompts a day</p>
                  </>
                )}
              </div>
              <div className="flex gap-2">
                {!sub && isStripeConfigured && (
                  <Link href="/pricing">
                    <Button>Upgrade</Button>
                  </Link>
                )}
                {sub && isStripeConfigured && (
                  <form action="/api/stripe/portal" method="post">
                    <Button type="submit" variant="secondary">
                      Manage billing
                    </Button>
                  </form>
                )}
              </div>
            </div>
          </Card>
        </div>
      </main>
    </>
  );
}
