import Link from "next/link";
import { redirect } from "next/navigation";
import { getSupabaseServer } from "@/lib/supabase/server";
import { LoginForm } from "./login-form";

export const metadata = { title: "Sign in" };

interface Props {
  searchParams: { next?: string; error?: string; message?: string };
}

export default async function LoginPage({ searchParams }: Props) {
  const supabase = await getSupabaseServer();
  if (supabase) {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (user) redirect(searchParams.next || "/app");
  }
  return (
    <main className="min-h-screen flex items-center justify-center p-6">
      <div className="w-full max-w-sm">
        <Link href="/" className="flex items-center gap-2 font-semibold mb-8 justify-center">
          <span className="inline-block h-6 w-6 rounded bg-accent" />
          AI Workspace
        </Link>
        <h1 className="text-2xl font-semibold text-center mb-6">Sign in</h1>
        <LoginForm
          next={searchParams.next}
          error={searchParams.error}
          message={searchParams.message}
        />
        <p className="text-sm text-muted-fg text-center mt-6">
          Don't have an account?{" "}
          <Link href="/signup" className="text-accent hover:underline">
            Sign up
          </Link>
        </p>
      </div>
    </main>
  );
}
