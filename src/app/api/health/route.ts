import { NextResponse } from "next/server";
import { isSupabaseConfigured, isStripeConfigured, isAIConfigured } from "@/lib/env";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json({
    ok: true,
    supabase: isSupabaseConfigured,
    stripe: isStripeConfigured,
    ai: isAIConfigured,
    timestamp: new Date().toISOString(),
  });
}
