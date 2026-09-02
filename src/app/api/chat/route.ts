/**
 * Streaming chat endpoint.
 *  - Validates the user owns the project (via RLS)
 *  - Checks usage tier (free = 5/day; paid = unlimited)
 *  - Persists user message, then streams the AI response
 *  - Persists the final assistant message when done
 *  - Records a usage_event for the daily counter
 */
import { NextResponse, type NextRequest } from "next/server";
import { getSupabaseServer } from "@/lib/supabase/server";
import {
  canSendPrompt,
  recordPrompt,
  FREE_TIER_DAILY_PROMPTS,
  getUserTierAndCount,
} from "@/lib/usage";
import { streamChat, type ChatMessage } from "@/lib/ai/client";
import { rateLimit, clientKey } from "@/lib/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  // 0. Per-IP rate limit: 30 req/min (generous; user-tier limit is the real gate)
  const ipKey = clientKey(req);
  const rl = rateLimit(`chat:${ipKey}`, { limit: 30, windowMs: 60_000 });
  if (!rl.ok) {
    return NextResponse.json(
      { error: `Too many requests. Try again in ${rl.retryAfterSec}s.` },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSec) } }
    );
  }

  const supabase = await getSupabaseServer();
  if (!supabase) {
    return NextResponse.json({ error: "Auth not configured" }, { status: 503 });
  }
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json().catch(() => null);
  if (!body || typeof body.message !== "string" || typeof body.projectId !== "string") {
    return NextResponse.json({ error: "Invalid body" }, { status: 400 });
  }
  const { projectId, message } = body;
  const trimmed = message.trim();
  if (!trimmed) return NextResponse.json({ error: "Empty message" }, { status: 400 });

  // 1. Verify project access (RLS will also enforce this on the read)
  const { data: project } = await supabase
    .from("projects")
    .select("id, workspaces!inner(owner_id)")
    .eq("id", projectId)
    .single();
  if (!project) {
    return NextResponse.json({ error: "Project not found" }, { status: 404 });
  }

  // 2. Tier + usage check
  const gate = await canSendPrompt(user.id);
  if (!gate.allowed) {
    return NextResponse.json({ error: gate.reason, promptsRemaining: 0 }, { status: 402 });
  }

  // 3. Persist user message
  await supabase.from("messages").insert({
    project_id: projectId,
    user_id: user.id,
    role: "user",
    content: trimmed,
  });
  await recordPrompt(user.id, { project_id: projectId });

  // 4. Build context from the last 20 messages
  const { data: history } = await supabase
    .from("messages")
    .select("role, content")
    .eq("project_id", projectId)
    .order("created_at", { ascending: true })
    .limit(20);
  const chatMessages: ChatMessage[] = (history ?? []).map((m) => ({
    role: m.role as "user" | "assistant" | "system",
    content: m.content,
  }));

  // 5. Stream the AI response
  let stream: ReadableStream<Uint8Array>;
  try {
    stream = await streamChat(chatMessages);
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || "AI provider error" }, { status: 502 });
  }

  // 6. Tee the stream: one copy to the client, one we accumulate to persist
  const [clientStream, persistStream] = stream.tee();
  let accumulated = "";
  const persistReader = persistStream.getReader();
  const decoder = new TextDecoder();
  (async () => {
    try {
      while (true) {
        const { done, value } = await persistReader.read();
        if (done) break;
        accumulated += decoder.decode(value, { stream: true });
      }
    } finally {
      persistReader.releaseLock();
      if (accumulated.trim()) {
        await supabase.from("messages").insert({
          project_id: projectId,
          user_id: user.id,
          role: "assistant",
          content: accumulated,
        });
      }
    }
  })();

  // 7. Send the client stream back, with a header so the UI can show remaining prompts
  const { tier, promptsUsedToday } = await getUserTierAndCount(user.id);
  const remaining =
    tier === "free"
      ? Math.max(0, FREE_TIER_DAILY_PROMPTS - promptsUsedToday)
      : Number.POSITIVE_INFINITY;
  return new Response(clientStream, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      "X-Accel-Buffering": "no",
      "X-Prompts-Remaining": String(remaining === Number.POSITIVE_INFINITY ? "∞" : remaining),
    },
  });
}
