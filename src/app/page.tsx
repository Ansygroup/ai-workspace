import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { MarketingHeader } from "@/components/marketing/header";
import { MarketingFooter } from "@/components/marketing/footer";
import { isAIConfigured, isSupabaseConfigured } from "@/lib/env";

export default function HomePage() {
  const configured = isSupabaseConfigured && isAIConfigured;

  return (
    <>
      <MarketingHeader />
      <main>
        <section className="container py-24 sm:py-32 text-center">
          <span className="badge-accent mb-4">v0.1 · in development</span>
          <h1 className="text-4xl sm:text-6xl font-bold tracking-tight">
            Chat with AI,
            <br />
            ship faster.
          </h1>
          <p className="mt-6 text-lg text-muted-fg max-w-xl mx-auto">
            A focused workspace for code-aware AI conversations. Save your projects, keep your
            history, upgrade when you need more.
          </p>
          <div className="mt-8 flex items-center justify-center gap-3">
            <Link href="/signup">
              <Button size="lg">Start free →</Button>
            </Link>
            <Link href="/pricing">
              <Button size="lg" variant="ghost">
                See pricing
              </Button>
            </Link>
          </div>
          {!configured && (
            <p className="mt-6 text-sm text-warn">
              ⚠ Demo mode — Supabase / OpenAI not configured. See{" "}
              <code className="bg-muted px-1.5 py-0.5 rounded">.env.example</code>.
            </p>
          )}
        </section>

        <section className="container py-16">
          <div className="grid gap-6 md:grid-cols-3">
            <Card>
              <CardHeader>
                <CardTitle>Code-aware</CardTitle>
                <CardDescription>
                  Built for engineers. The model knows your stack, formats code properly, and gives
                  runnable examples.
                </CardDescription>
              </CardHeader>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle>Saved projects</CardTitle>
                <CardDescription>
                  Every chat lives in a project. Your context, history, and notes — searchable,
                  exportable, never lost.
                </CardDescription>
              </CardHeader>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle>Honest pricing</CardTitle>
                <CardDescription>
                  5 free prompts a day. No card. Pro at $19/mo when you outgrow it.
                </CardDescription>
              </CardHeader>
            </Card>
          </div>
        </section>
      </main>
      <MarketingFooter />
    </>
  );
}
