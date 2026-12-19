import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { PLAN_DETAILS, stripe, type PaidTier } from "@/lib/stripe";

export const runtime = "nodejs";

export async function POST(req: Request) {
  try {
    if (!process.env.STRIPE_SECRET_KEY) return NextResponse.json({ error: "Payments are not configured yet." }, { status: 503 });
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Please sign in." }, { status: 401 });
    const body = await req.json().catch(() => ({}));
    const tier = body?.tier as PaidTier;
    if (!tier || !(tier in PLAN_DETAILS)) return NextResponse.json({ error: "Choose a valid plan." }, { status: 400 });

    const { data: existing } = await supabase.from("subscriptions").select("stripe_customer_id").eq("user_id", user.id).maybeSingle();
    const origin = process.env.NEXT_PUBLIC_SITE_URL || new URL(req.url).origin;
    const session = await stripe.checkout.sessions.create({
      mode: "subscription",
      customer: existing?.stripe_customer_id || undefined,
      customer_email: existing?.stripe_customer_id ? undefined : user.email || undefined,
      client_reference_id: user.id,
      metadata: { user_id: user.id, tier },
      subscription_data: { metadata: { user_id: user.id, tier } },
      adaptive_pricing: { enabled: true },
      line_items: [{
        quantity: 1,
        price_data: {
          currency: "usd",
          unit_amount: PLAN_DETAILS[tier].amount,
          recurring: { interval: "month" },
          product_data: { name: PLAN_DETAILS[tier].name, description: "Monthly Conectida membership" },
        },
      }],
      success_url: `${origin}/billing?success=1&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${origin}/plans?checkout=cancelled`,
      allow_promotion_codes: true,
    });
    if (!session.url) return NextResponse.json({ error: "Could not create checkout session." }, { status: 502 });
    return NextResponse.json({ url: session.url });
  } catch (error) {
    console.error("Stripe checkout error", error);
    return NextResponse.json({ error: "Unable to start checkout. Please try again." }, { status: 500 });
  }
}
