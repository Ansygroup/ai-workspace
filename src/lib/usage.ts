/**
 * Usage tracking + tier gating.
 *
 * Free tier: FREE_TIER_DAILY_PROMPTS per day.
 * Paid tier (Pro/Team): unlimited.
 *
 * `usage_events` table stores every prompt attempt; we count rows
 * in the current UTC day to decide if the user can send another.
 * The `daily-reset` cron is a safety net — the day boundary itself
 * is what matters.
 */
import { getSupabaseServer } from "@/lib/supabase/server";
import { FREE_TIER_DAILY_PROMPTS } from "@/lib/env";

// Re-export so consumers can do `import { ... } from "@/lib/usage"`
export { FREE_TIER_DAILY_PROMPTS };

export type Tier = "free" | "pro" | "team";

export async function getUserTierAndCount(
  userId: string
): Promise<{ tier: Tier; promptsUsedToday: number; dailyLimit: number }> {
  const supabase = await getSupabaseServer();
  if (!supabase) return { tier: "free", promptsUsedToday: 0, dailyLimit: FREE_TIER_DAILY_PROMPTS };

  const { data: sub } = await supabase
    .from("subscriptions")
    .select("status, price_id, current_period_end")
    .eq("user_id", userId)
    .in("status", ["active", "trialing"])
    .order("current_period_end", { ascending: false })
    .limit(1)
    .maybeSingle();

  const tier: Tier =
    sub?.price_id &&
    (sub.price_id === process.env.STRIPE_PRICE_TEAM_MONTHLY || sub.status === "trialing")
      ? "team"
      : sub
        ? "pro"
        : "free";

  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);

  const { count } = await supabase
    .from("usage_events")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId)
    .eq("event_type", "prompt")
    .gte("created_at", today.toISOString());

  return {
    tier,
    promptsUsedToday: count ?? 0,
    dailyLimit: tier === "free" ? FREE_TIER_DAILY_PROMPTS : Number.POSITIVE_INFINITY,
  };
}

export async function canSendPrompt(
  userId: string
): Promise<{ allowed: boolean; reason?: string; remaining: number }> {
  const { tier, promptsUsedToday, dailyLimit } = await getUserTierAndCount(userId);
  if (tier !== "free") return { allowed: true, remaining: Number.POSITIVE_INFINITY };
  const remaining = Math.max(0, dailyLimit - promptsUsedToday);
  if (remaining <= 0) {
    return {
      allowed: false,
      reason: `You've used all ${FREE_TIER_DAILY_PROMPTS} free prompts today. Upgrade to Pro for unlimited.`,
      remaining: 0,
    };
  }
  return { allowed: true, remaining };
}

export async function recordPrompt(userId: string, metadata: Record<string, unknown> = {}) {
  const supabase = await getSupabaseServer();
  if (!supabase) return;
  await supabase.from("usage_events").insert({
    user_id: userId,
    event_type: "prompt",
    metadata,
  });
}
