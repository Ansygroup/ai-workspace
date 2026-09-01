/**
 * Tiny AI proxy. Streams responses from any OpenAI-compatible
 * endpoint. If OPENAI_API_KEY isn't set, returns a friendly
 * "AI not configured" reply so the rest of the app still works.
 */
import { env, isAIConfigured } from "@/lib/env";

export type ChatMessage = { role: "system" | "user" | "assistant"; content: string };

const SYSTEM_PROMPT = `You are AI Workspace — a focused, code-aware AI assistant.
- Be concise, direct, and actionable.
- Use markdown for code, lists, and structure.
- When the user asks for code, prefer runnable examples.
- If you don't know, say so — don't invent APIs or file paths.`;

export async function streamChat(
  messages: ChatMessage[],
  signal?: AbortSignal
): Promise<ReadableStream<Uint8Array>> {
  if (!isAIConfigured) {
    return new ReadableStream({
      start(controller) {
        const msg =
          "AI is not configured on this deployment. " +
          "Set OPENAI_API_KEY in your environment to enable the chat. " +
          "All other features (workspaces, billing, auth) work regardless.";
        controller.enqueue(new TextEncoder().encode(msg));
        controller.close();
      },
    });
  }

  const res = await fetch(`${env.OPENAI_BASE_URL}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${env.OPENAI_API_KEY}`,
    },
    body: JSON.stringify({
      model: env.OPENAI_MODEL,
      stream: true,
      messages: [{ role: "system", content: SYSTEM_PROMPT }, ...messages],
      temperature: 0.7,
    }),
    signal,
  });

  if (!res.ok || !res.body) {
    const text = await res.text().catch(() => "");
    throw new Error(`AI provider error (${res.status}): ${text.slice(0, 200)}`);
  }

  // Parse SSE and re-emit only the delta content as a clean stream.
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  const encoder = new TextEncoder();

  return new ReadableStream({
    async start(controller) {
      let buffer = "";
      try {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split("\n");
          buffer = lines.pop() ?? "";
          for (const line of lines) {
            const trimmed = line.trim();
            if (!trimmed.startsWith("data:")) continue;
            const data = trimmed.slice(5).trim();
            if (data === "[DONE]") continue;
            try {
              const json = JSON.parse(data);
              const delta = json.choices?.[0]?.delta?.content;
              if (delta) controller.enqueue(encoder.encode(delta));
            } catch {
              // ignore parse errors on partial chunks
            }
          }
        }
      } catch (e) {
        controller.error(e);
      } finally {
        controller.close();
        reader.releaseLock();
      }
    },
  });
}
