/**
 * GET /api/admin/usage?days=30
 * Admin-only: returns platform-wide usage stats for the chart on /admin.
 */
import { NextResponse, type NextRequest } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase/server";
import { isAdminEmail } from "@/lib/env";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const supabase = getSupabaseAdmin();
  if (!supabase) {
    return NextResponse.json({ error: "Supabase not configured" }, { status: 503 });
  }
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user || !isAdminEmail(user.email ?? null)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const days = Math.max(
    1,
    Math.min(365, parseInt(req.nextUrl.searchParams.get("days") || "30", 10))
  );
  const since = new Date();
  since.setDate(since.getDate() - days);
  since.setUTCHours(0, 0, 0, 0);

  const { data, error } = await supabase
    .from("usage_events")
    .select("created_at, event_type")
    .eq("event_type", "prompt")
    .gte("created_at", since.toISOString());

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const counts: Record<string, number> = {};
  for (const r of data ?? []) {
    const k = new Date(r.created_at).toISOString().slice(0, 10);
    counts[k] = (counts[k] ?? 0) + 1;
  }

  // Build a complete date range with zeros for missing days
  const series: { date: string; count: number }[] = [];
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const k = d.toISOString().slice(0, 10);
    series.push({ date: k, count: counts[k] ?? 0 });
  }

  return NextResponse.json({ days, total: data?.length ?? 0, series });
}
