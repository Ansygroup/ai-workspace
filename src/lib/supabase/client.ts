/**
 * Browser-side Supabase client. Uses @supabase/ssr to read cookies
 * (so server components and middleware can refresh the session).
 *
 * Only call this from Client Components. For server-side requests
 * that need user context, use the server client in lib/supabase/server.ts.
 */
"use client";

import { createBrowserClient } from "@supabase/ssr";
import { isSupabaseConfigured, env } from "@/lib/env";

let cached: ReturnType<typeof createBrowserClient> | null = null;

export function getSupabaseBrowser() {
  if (!isSupabaseConfigured) return null;
  if (cached) return cached;
  cached = createBrowserClient(
    env.NEXT_PUBLIC_SUPABASE_URL!,
    env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );
  return cached;
}
