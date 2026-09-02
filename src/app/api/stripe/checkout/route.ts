/**
 * Stripe Checkout — start a subscription.
 * Body: { priceId: string } or form-encoded priceId + tier.
 * On success: redirect to Stripe Checkout.
 * On cancel/error: redirect back to /pricing with a message.
 */
import { NextResponse, type NextRequest } from "next/server";
import { getSupabaseServer } from "@/lib/supabase/server";
import { getStripe } from "@/lib/stripe/client";
import { env } from "@/lib/env";

export async function POST(req: NextRequest) {
  const stripe = getStripe();
  if (!stripe) {
    return NextResponse.redirect(new URL("/pricing?error=stripe_not_configured", req.url), {
      status: 303,
    });
  }
  const supabase = await getSupabaseServer();
  if (!supabase) {
    return NextResponse.redirect(new URL("/pricing?error=auth_not_configured", req.url), {
      status: 303,
    });
  }
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user || !user.email) {
    return NextResponse.redirect(
      new URL("/login?next=/pricing&message=Sign+in+to+subscribe", req.url),
      { status: 303 }
    );
  }

  const ct = req.headers.get("content-type") || "";
  let priceId = "";
  if (ct.includes("application/x-www-form-urlencoded")) {
    const form = await req.formData();
    priceId = (form.get("priceId") as string) || "";
  } else {
    const body = await req.json().catch(() => ({}));
    priceId = body.priceId || "";
  }

  if (!priceId) {
    return NextResponse.redirect(new URL("/pricing?error=missing_price", req.url), { status: 303 });
  }

  // Re-use the same Stripe customer for repeat purchases
  let customerId: string | undefined;
  const { data: existing } = await supabase
    .from("subscriptions")
    .select("id")
    .eq("user_id", user.id)
    .limit(1)
    .maybeSingle();
  // (We don't store the customer ID yet — Stripe Checkout will create one and we read it in the webhook.)

  try {
    const session = await stripe.checkout.sessions.create({
      mode: "subscription",
      payment_method_types: ["card"],
      line_items: [{ price: priceId, quantity: 1 }],
      customer_email: user.email,
      success_url: `${env.NEXT_PUBLIC_APP_URL}/app/settings?subscribed=1`,
      cancel_url: `${env.NEXT_PUBLIC_APP_URL}/pricing?canceled=1`,
      metadata: { user_id: user.id },
      subscription_data: { metadata: { user_id: user.id } },
    });
    if (!session.url) {
      return NextResponse.redirect(new URL("/pricing?error=no_session_url", req.url), {
        status: 303,
      });
    }
    return NextResponse.redirect(session.url, { status: 303 });
  } catch (e: any) {
    return NextResponse.redirect(
      new URL(`/pricing?error=${encodeURIComponent(e?.message || "stripe_error")}`, req.url),
      { status: 303 }
    );
  }
}
