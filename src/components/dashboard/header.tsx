import Link from "next/link";
import { getSupabaseServer } from "@/lib/supabase/server";
import { Button } from "@/components/ui/button";
import { LogOut, Settings, User } from "lucide-react";
import { ThemeToggle } from "@/components/theme-toggle";

export async function DashboardHeader() {
  const supabase = await getSupabaseServer();
  const {
    data: { user },
  } = (await supabase?.auth.getUser()) ?? { data: { user: null } };

  if (!user) return null;

  const { data: profile } = await supabase!
    .from("profiles")
    .select("full_name, email")
    .eq("id", user.id)
    .single();

  return (
    <header className="border-b sticky top-0 z-30 bg-bg/80 backdrop-blur">
      <div className="container flex h-14 items-center justify-between gap-4">
        <Link href="/app" className="flex items-center gap-2 font-semibold">
          <span className="inline-block h-6 w-6 rounded bg-accent" />
          AI Workspace
        </Link>
        <div className="flex items-center gap-2">
          <Link href="/app/settings" className="hidden sm:inline-flex">
            <Button variant="ghost" size="sm">
              <Settings className="h-4 w-4" />
            </Button>
          </Link>
          <ThemeToggle />
          <div className="flex items-center gap-2 text-sm">
            <User className="h-4 w-4 text-muted-fg" />
            <span className="text-muted-fg hidden sm:inline">{profile?.email || user.email}</span>
          </div>
          <form action="/api/auth/logout" method="post">
            <Button variant="ghost" size="sm" type="submit">
              <LogOut className="h-4 w-4" />
              <span className="hidden sm:inline">Sign out</span>
            </Button>
          </form>
        </div>
      </div>
    </header>
  );
}
