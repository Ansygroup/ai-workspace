"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Send, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

type Msg = {
  id?: string;
  role: "user" | "assistant" | "system";
  content: string;
  createdAt?: string;
};

export function ChatClient({
  projectId,
  initialMessages,
}: {
  projectId: string;
  initialMessages: Msg[];
}) {
  const [messages, setMessages] = useState<Msg[]>(initialMessages);
  const [input, setInput] = useState("");
  const [streaming, setStreaming] = useState(false);
  const [error, setError] = useState("");
  const [remaining, setRemaining] = useState<number | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages]);

  async function onSend(e: React.FormEvent) {
    e.preventDefault();
    const text = input.trim();
    if (!text || streaming) return;
    setError("");
    const userMsg: Msg = { role: "user", content: text, createdAt: new Date().toISOString() };
    setMessages((m) => [...m, userMsg]);
    setInput("");
    setStreaming(true);

    // Reserve an empty assistant message we stream into
    const assistantId = `tmp-${Date.now()}`;
    setMessages((m) => [...m, { id: assistantId, role: "assistant", content: "" }]);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ projectId, message: text }),
      });
      if (!res.ok || !res.body) {
        const err = await res.json().catch(() => ({}));
        setError(err.error || `Request failed (${res.status})`);
        setMessages((m) => m.filter((x) => x.id !== assistantId));
        return;
      }
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let acc = "";
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        acc += decoder.decode(value, { stream: true });
        setMessages((m) => m.map((x) => (x.id === assistantId ? { ...x, content: acc } : x)));
      }
      // Refresh remaining prompts (free tier only)
      try {
        const r = res.headers.get("x-prompts-remaining");
        if (r) setRemaining(parseInt(r, 10));
      } catch {}
    } catch (e: any) {
      setError(e?.message || "Network error");
      setMessages((m) => m.filter((x) => x.id !== assistantId));
    } finally {
      setStreaming(false);
    }
  }

  return (
    <div className="flex-1 flex flex-col border rounded-lg bg-card overflow-hidden">
      <div ref={scrollRef} className="flex-1 overflow-y-auto p-6 space-y-4">
        {messages.length === 0 && (
          <div className="text-center text-muted-fg py-12">
            <p className="text-lg">Start the conversation</p>
            <p className="text-sm mt-1">Ask anything — code, debugging, architecture, writing.</p>
          </div>
        )}
        {messages.map((m, i) => (
          <div
            key={m.id ?? i}
            className={cn("flex", m.role === "user" ? "justify-end" : "justify-start")}
          >
            <div
              className={cn(
                "max-w-[80%] rounded-lg px-4 py-2.5 text-sm",
                m.role === "user" ? "bg-accent text-accent-fg" : "bg-muted"
              )}
            >
              {m.content || (m.role === "assistant" && streaming ? "…" : "")}
            </div>
          </div>
        ))}
      </div>
      {error && <div className="px-6 py-2 text-sm text-danger bg-danger/10 border-t">{error}</div>}
      <form onSubmit={onSend} className="border-t p-3 flex items-center gap-2">
        <textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              onSend(e);
            }
          }}
          placeholder="Type a message… (Enter to send, Shift+Enter for newline)"
          className="input flex-1 resize-none min-h-[44px] max-h-40"
          rows={1}
          disabled={streaming}
        />
        <Button type="submit" disabled={streaming || !input.trim()}>
          {streaming ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
        </Button>
      </form>
      {remaining !== null && (
        <p className="text-xs text-muted-fg px-3 pb-2">
          {remaining} prompt{remaining === 1 ? "" : "s"} left today
        </p>
      )}
    </div>
  );
}
