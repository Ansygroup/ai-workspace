import { Card, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { isSupabaseConfigured, isStripeConfigured, isAIConfigured } from "@/lib/env";

export const metadata = { title: "Setup required" };

export default function SetupRequiredPage() {
  const items = [
    {
      name: "Supabase (Auth + DB + RLS)",
      ready: isSupabaseConfigured,
      hint: "NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY",
    },
    {
      name: "Stripe (Subscriptions)",
      ready: isStripeConfigured,
      hint: "STRIPE_SECRET_KEY, STRIPE_PUBLISHABLE_KEY, STRIPE_WEBHOOK_SECRET, STRIPE_PRICE_*",
    },
    {
      name: "AI provider (Chat)",
      ready: isAIConfigured,
      hint: "OPENAI_API_KEY (or any OpenAI-compatible key)",
    },
  ];
  return (
    <main className="min-h-screen flex items-center justify-center p-6">
      <div className="w-full max-w-xl">
        <h1 className="text-3xl font-bold mb-2">Setup required</h1>
        <p className="text-muted-fg mb-6">
          This deployment is missing some configuration. Copy{" "}
          <code className="bg-muted px-1.5 py-0.5 rounded text-sm">.env.example</code> to{" "}
          <code className="bg-muted px-1.5 py-0.5 rounded text-sm">.env.local</code> and fill in the
          keys below.
        </p>
        <div className="space-y-3">
          {items.map((it) => (
            <Card key={it.name} className={it.ready ? "border-success/50" : "border-warn/50"}>
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <span className={it.ready ? "text-success" : "text-warn"}>
                      {it.ready ? "✓" : "○"}
                    </span>
                    <h3 className="font-semibold">{it.name}</h3>
                  </div>
                  <p className="text-xs text-muted-fg mt-1">{it.hint}</p>
                </div>
                <span className={it.ready ? "badge-success" : "badge-warn"}>
                  {it.ready ? "Ready" : "Missing"}
                </span>
              </div>
            </Card>
          ))}
        </div>
        <p className="text-sm text-muted-fg mt-6">
          See{" "}
          <a href="https://github.com" className="text-accent hover:underline">
            DEPLOY.md
          </a>{" "}
          for a step-by-step walkthrough.
        </p>
      </div>
    </main>
  );
}
