import Link from "next/link";
import { redirect } from "next/navigation";
import { getSupabaseServer } from "@/lib/supabase/server";
import { SignupForm } from "./signup-form";

export const metadata = { title: "Sign up" };

export default async function SignupPage() {
  const supabase = await getSupabaseServer();
  if (supabase) {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (user) redirect("/app");
  }
  return (
    <main className="min-h-screen flex items-center justify-center p-6">
      <div className="w-full max-w-sm">
        <Link href="/" className="flex items-center gap-2 font-semibold mb-8 justify-center">
          <span className="inline-block h-6 w-6 rounded bg-accent" />
          AI Workspace
        </Link>
        <h1 className="text-2xl font-semibold text-center mb-2">Create your account</h1>
        <p className="text-sm text-muted-fg text-center mb-6">
          5 free prompts a day. No card required.
        </p>
        <SignupForm />
        <p className="text-sm text-muted-fg text-center mt-6">
          Already have an account?{" "}
          <Link href="/login" className="text-accent hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </main>
  );
}
