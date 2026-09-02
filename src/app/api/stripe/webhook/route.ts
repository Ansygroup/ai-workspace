/**
 * Stripe webhook. Events we handle:
 *  - customer.subscription.created
 *  - customer.subscription.updated
 *  - customer.subscription.deleted
 *  - invoice.payment_succeeded (optional, for renewals)
 *
 * Always verifies the signature with STRIPE_WEBHOOK_SECRET.
 * Uses the admin Supabase client (RLS-bypass) to upsert.
 */
import { NextResponse, type NextRequest } from "next/server";
import { getStripe, getStripeWebhookSecret } from "@/lib/stripe/client";
import { getSupabaseAdmin } from "@/lib/supabase/server";
import type Stripe from "stripe";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const stripe = getStripe();
  const secret = getStripeWebhookSecret();
  const supabase = getSupabaseAdmin();
  if (!stripe || !secret) {
    return NextResponse.json({ error: "Stripe webhook not configured" }, { status: 503 });
  }
  if (!supabase) {
    return NextResponse.json({ error: "Supabase admin not configured" }, { status: 503 });
  }

  const sig = req.headers.get("stripe-signature");
  if (!sig) return NextResponse.json({ error: "Missing stripe-signature" }, { status: 400 });

  const raw = await req.text();
  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(raw, sig, secret);
  } catch (e: any) {
    return NextResponse.json({ error: `Invalid signature: ${e?.message}` }, { status: 400 });
  }

  try {
    switch (event.type) {
      case "customer.subscription.created":
      case "customer.subscription.updated":
      case "customer.subscription.deleted": {
        const sub = event.data.object as Stripe.Subscription;
        const userId = (sub.metadata?.user_id as string | undefined) ?? null;
        if (!userId) {
          // Fallback: find user by email through the customer
          if (typeof sub.customer === "string") {
            const customer = await stripe.customers.retrieve(sub.customer);
            if (customer && !customer.deleted && customer.email) {
              const { data: profile } = await supabase
                .from("profiles")
                .select("id")
                .eq("email", customer.email)
                .maybeSingle();
              if (profile) {
                await upsertSubscription(supabase, sub, profile.id);
              }
            }
          }
        } else {
          await upsertSubscription(supabase, sub, userId);
        }
        break;
      }
      case "invoice.payment_succeeded":
        // The subscription.updated event usually covers this; nothing to do here.
        break;
      default:
        // Unhandled events are OK — Stripe will retry only if we 5xx.
        break;
    }
    return NextResponse.json({ received: true });
  } catch (e: any) {
    console.error("webhook handler error:", e);
    return NextResponse.json({ error: e?.message || "handler error" }, { status: 500 });
  }
}

async function upsertSubscription(
  supabase: ReturnType<typeof getSupabaseAdmin>,
  sub: Stripe.Subscription,
  userId: string
) {
  if (!supabase) return;
  const item = sub.items.data[0];
  await supabase.from("subscriptions").upsert(
    {
      id: sub.id,
      user_id: userId,
      status: sub.status,
      price_id: item?.price.id ?? null,
      product_id:
        typeof item?.price.product === "string"
          ? item.price.product
          : (item?.price.product.id ?? null),
      current_period_start: new Date(sub.current_period_start * 1000).toISOString(),
      current_period_end: new Date(sub.current_period_end * 1000).toISOString(),
      cancel_at_period_end: sub.cancel_at_period_end,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "id" }
  );
}
