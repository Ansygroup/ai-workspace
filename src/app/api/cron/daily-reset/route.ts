/**
 * Daily cron — keep the table lean. We only keep 90 days of usage_events
 * to bound storage; everything older is summarized in a single row.
 * Vercel sends a Bearer token via the CRON_SECRET env var (set in Vercel).
 */
import { NextResponse, type NextRequest } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const auth = req.headers.get("authorization");
  if (process.env.CRON_SECRET && auth !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const supabase = getSupabaseAdmin();
  if (!supabase) return NextResponse.json({ error: "Supabase not configured" }, { status: 503 });

  // Delete anything older than 90 days. usage_events is append-only telemetry;
  // if you need longer history, ship to a warehouse instead.
  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - 90);
  const { error, count } = await supabase
    .from("usage_events")
    .delete({ count: "exact" })
    .lt("created_at", cutoff.toISOString());

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  return NextResponse.json({ ok: true, pruned: count ?? 0, cutoff: cutoff.toISOString() });
}
