/**
 * Daily / monthly / total usage stats for a user.
 * Returns counts of prompts in the last N days, broken down by day.
 */
import { getSupabaseServer } from "@/lib/supabase/server";

export interface DailyCount {
  date: string; // YYYY-MM-DD
  count: number;
}

export async function getUserUsageStats(userId: string, days = 30): Promise<DailyCount[]> {
  const supabase = await getSupabaseServer();
  if (!supabase) return [];
  const since = new Date();
  since.setDate(since.getDate() - days);
  since.setUTCHours(0, 0, 0, 0);

  // Postgres-side aggregation. RLS still applies.
  const { data, error } = await supabase.rpc("get_user_usage_stats", {
    p_user_id: userId,
    p_since: since.toISOString(),
  });

  if (error) {
    // Fall back to a client-side aggregation if the RPC isn't installed.
    return await getUserUsageStatsFallback(supabase, userId, since);
  }
  return (data ?? []) as DailyCount[];
}

async function getUserUsageStatsFallback(
  supabase: Awaited<ReturnType<typeof getSupabaseServer>>,
  userId: string,
  since: Date
): Promise<DailyCount[]> {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from("usage_events")
    .select("created_at")
    .eq("user_id", userId)
    .eq("event_type", "prompt")
    .gte("created_at", since.toISOString());

  if (error || !data) return [];

  const counts: Record<string, number> = {};
  for (const row of data) {
    const d = new Date(row.created_at);
    const key = d.toISOString().slice(0, 10);
    counts[key] = (counts[key] ?? 0) + 1;
  }
  return Object.entries(counts)
    .map(([date, count]) => ({ date, count }))
    .sort((a, b) => a.date.localeCompare(b.date));
}

export async function getUserTotalPromptCount(userId: string): Promise<number> {
  const supabase = await getSupabaseServer();
  if (!supabase) return 0;
  const { count } = await supabase
    .from("usage_events")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId)
    .eq("event_type", "prompt");
  return count ?? 0;
}
