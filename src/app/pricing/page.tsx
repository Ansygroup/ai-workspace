import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { MarketingHeader } from "@/components/marketing/header";
import { MarketingFooter } from "@/components/marketing/footer";
import { FREE_TIER_DAILY_PROMPTS } from "@/lib/env";
import { Check } from "lucide-react";

type Tier = {
  id: string;
  name: string;
  price: number;
  interval: string;
  features: string[];
  cta: string;
  href?: string;
  priceId?: string | null;
  highlight?: boolean;
};

export default function PricingPage() {
  const tiers: Tier[] = [
    {
      id: "free",
      name: "Free",
      price: 0,
      interval: "forever",
      features: [
        `${FREE_TIER_DAILY_PROMPTS} prompts per day`,
        "1 workspace",
        "Chat history (7 days)",
        "Community support",
      ],
      cta: "Get started",
      href: "/signup",
    },
    {
      id: "pro",
      name: "Pro",
      price: 19,
      interval: "month",
      features: [
        "Unlimited AI prompts",
        "10 workspaces",
        "Code-aware responses",
        "Export to markdown",
        "Email support",
      ],
      cta: "Subscribe",
      priceId: process.env.STRIPE_PRICE_PRO_MONTHLY,
    },
    {
      id: "team",
      name: "Team",
      price: 49,
      interval: "month",
      features: [
        "Everything in Pro",
        "5 team seats",
        "Shared workspaces",
        "Priority support",
        "Usage analytics",
      ],
      cta: "Subscribe",
      priceId: process.env.STRIPE_PRICE_TEAM_MONTHLY,
      highlight: true,
    },
  ];

  return (
    <>
      <MarketingHeader />
      <main className="container py-16">
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold">Pricing</h1>
          <p className="text-muted-fg mt-2">Start free. Upgrade when you outgrow it.</p>
        </div>

        <div className="grid gap-6 md:grid-cols-3 max-w-5xl mx-auto">
          {tiers.map((tier) => (
            <Card key={tier.id} className={tier.highlight ? "border-accent shadow-lg" : ""}>
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-xl font-semibold">{tier.name}</h3>
                {tier.highlight && <Badge variant="accent">Most popular</Badge>}
              </div>
              <div className="mb-6">
                <span className="text-4xl font-bold">${tier.price}</span>
                <span className="text-muted-fg"> / {tier.interval}</span>
              </div>
              <ul className="space-y-2 mb-6 text-sm">
                {tier.features.map((f) => (
                  <li key={f} className="flex items-start gap-2">
                    <Check className="h-4 w-4 text-success mt-0.5 shrink-0" />
                    <span>{f}</span>
                  </li>
                ))}
              </ul>
              {tier.id === "free" ? (
                <Link href={tier.href!}>
                  <Button variant="secondary" className="w-full">
                    {tier.cta}
                  </Button>
                </Link>
              ) : (
                <form action="/api/stripe/checkout" method="post">
                  <input type="hidden" name="priceId" value={tier.priceId || ""} />
                  <input type="hidden" name="tier" value={tier.id} />
                  <Button className="w-full" type="submit">
                    {tier.cta}
                  </Button>
                </form>
              )}
            </Card>
          ))}
        </div>
      </main>
      <MarketingFooter />
    </>
  );
}
