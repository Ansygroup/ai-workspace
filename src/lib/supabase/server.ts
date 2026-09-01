/**
 * Server-side Supabase clients:
 *  - getSupabaseServer(): respects user RLS — use in pages/route handlers
 *    that act on behalf of the logged-in user.
 *  - getSupabaseAdmin(): service role, bypasses RLS — use ONLY in
 *    trusted server contexts (webhooks, cron jobs, admin tasks).
 */
import { cookies } from "next/headers";
import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { createClient as createAdminClient } from "@supabase/supabase-js";
import { env, isSupabaseConfigured, isSupabaseServerConfigured } from "@/lib/env";

export async function getSupabaseServer() {
  if (!isSupabaseConfigured) return null;
  const cookieStore = cookies();

  return createServerClient(
    env.NEXT_PUBLIC_SUPABASE_URL!,
    env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        get(name: string) {
          return cookieStore.get(name)?.value;
        },
        set(name: string, value: string, options: CookieOptions) {
          try {
            cookieStore.set({ name, value, ...options });
          } catch {
            // The `set` method was called from a Server Component.
            // This can be ignored if you have middleware refreshing user sessions.
          }
        },
        remove(name: string, options: CookieOptions) {
          try {
            cookieStore.set({ name, value: "", ...options });
          } catch {
            // ignore — same reason as above
          }
        },
      },
    }
  );
}

export function getSupabaseAdmin() {
  if (!isSupabaseServerConfigured) return null;
  return createAdminClient(
    env.NEXT_PUBLIC_SUPABASE_URL!,
    env.SUPABASE_SERVICE_ROLE_KEY!,
    {
      auth: { autoRefreshToken: false, persistSession: false },
    }
  );
}
