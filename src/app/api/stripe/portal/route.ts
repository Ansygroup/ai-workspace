/**
 * Customer portal — sign-in required, redirects to Stripe's hosted portal
 * where they can update card, cancel, download invoices, etc.
 */
import { NextResponse, type NextRequest } from "next/server";
import { getSupabaseServer } from "@/lib/supabase/server";
import { getStripe } from "@/lib/stripe/client";
import { env } from "@/lib/env";

export async function POST(req: NextRequest) {
  const stripe = getStripe();
  if (!stripe)
    return NextResponse.redirect(new URL("/app/settings?error=stripe_not_configured", req.url), {
      status: 303,
    });
  const supabase = await getSupabaseServer();
  if (!supabase)
    return NextResponse.redirect(new URL("/app/settings?error=auth_not_configured", req.url), {
      status: 303,
    });
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user || !user.email)
    return NextResponse.redirect(new URL("/login", req.url), { status: 303 });

  // Find the customer's Stripe ID by looking at their most recent subscription
  const { data: sub } = await supabase
    .from("subscriptions")
    .select("id")
    .eq("user_id", user.id)
    .order("current_period_end", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (!sub) {
    return NextResponse.redirect(new URL("/pricing", req.url), { status: 303 });
  }

  try {
    const subscription = await stripe.subscriptions.retrieve(sub.id);
    const customerId =
      typeof subscription.customer === "string" ? subscription.customer : subscription.customer.id;
    const portal = await stripe.billingPortal.sessions.create({
      customer: customerId,
      return_url: `${env.NEXT_PUBLIC_APP_URL}/app/settings`,
    });
    return NextResponse.redirect(portal.url, { status: 303 });
  } catch (e: any) {
    return NextResponse.redirect(
      new URL(`/app/settings?error=${encodeURIComponent(e?.message || "portal_error")}`, req.url),
      { status: 303 }
    );
  }
}
