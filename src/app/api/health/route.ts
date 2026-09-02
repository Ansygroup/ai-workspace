import { NextResponse } from "next/server";
import { isSupabaseConfigured, isStripeConfigured, isAIConfigured } from "@/lib/env";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const startedAt = Date.now();

export async function GET() {
  return NextResponse.json({
    ok: true,
    service: "ai-workspace",
    version: process.env.npm_package_version || "0.1.0",
    commit: process.env.VERCEL_GIT_COMMIT_SHA || process.env.GIT_COMMIT || "local",
    environment: process.env.NODE_ENV || "development",
    uptime_seconds: Math.round((Date.now() - startedAt) / 1000),
    subsystems: {
      supabase: isSupabaseConfigured,
      stripe: isStripeConfigured,
      ai: isAIConfigured,
    },
    timestamp: new Date().toISOString(),
  });
}
