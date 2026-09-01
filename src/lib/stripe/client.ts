import Stripe from "stripe";
import { env, isStripeConfigured } from "@/lib/env";

let cached: Stripe | null = null;

export function getStripe(): Stripe | null {
  if (!isStripeConfigured) return null;
  if (cached) return cached;
  cached = new Stripe(env.STRIPE_SECRET_KEY!, {
    apiVersion: "2025-02-24.acacia",
    typescript: true,
    appInfo: { name: "AI Workspace", version: "0.1.0" },
  });
  return cached;
}

export function getStripePublishableKey(): string | null {
  return env.STRIPE_PUBLISHABLE_KEY ?? null;
}

export function getStripeWebhookSecret(): string | null {
  return env.STRIPE_WEBHOOK_SECRET ?? null;
}
