"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { getSupabaseBrowser } from "@/lib/supabase/client";

export function LoginForm({
  next,
  error: initialError,
  message,
}: {
  next?: string;
  error?: string;
  message?: string;
}) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(initialError || "");

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    const supabase = getSupabaseBrowser();
    if (!supabase) {
      setError("Auth is not configured. Set NEXT_PUBLIC_SUPABASE_URL/ANON_KEY in .env.local.");
      setLoading(false);
      return;
    }
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) {
      setError(error.message);
      setLoading(false);
      return;
    }
    router.push(next || "/app");
    router.refresh();
  }

  async function onGoogle() {
    const supabase = getSupabaseBrowser();
    if (!supabase) {
      setError("Auth is not configured.");
      return;
    }
    await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${window.location.origin}/auth/callback?next=${next || "/app"}` },
    });
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      {message && (
        <p className="text-sm text-success bg-success/10 border border-success/30 rounded-md p-3">
          {message}
        </p>
      )}
      {error && (
        <p className="text-sm text-danger bg-danger/10 border border-danger/30 rounded-md p-3">
          {error}
        </p>
      )}
      <div>
        <label className="text-sm font-medium mb-1.5 block">Email</label>
        <Input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
          autoComplete="email"
        />
      </div>
      <div>
        <label className="text-sm font-medium mb-1.5 block">Password</label>
        <Input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
          autoComplete="current-password"
          minLength={6}
        />
      </div>
      <Button type="submit" className="w-full" disabled={loading}>
        {loading ? "Signing in…" : "Sign in"}
      </Button>
      <div className="relative my-4">
        <div className="absolute inset-0 flex items-center">
          <div className="w-full border-t" />
        </div>
        <div className="relative flex justify-center text-xs">
          <span className="bg-bg px-2 text-muted-fg">or</span>
        </div>
      </div>
      <Button type="button" variant="secondary" className="w-full" onClick={onGoogle}>
        Continue with Google
      </Button>
    </form>
  );
}
