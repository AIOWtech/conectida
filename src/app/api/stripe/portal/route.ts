import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { stripe } from "@/lib/stripe";

export const runtime = "nodejs";

export async function POST(req: Request) {
  try {
    if (!process.env.STRIPE_SECRET_KEY) return NextResponse.json({ error: "Billing is not configured yet." }, { status: 503 });
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Please sign in." }, { status: 401 });
    const { data: subscription } = await supabase.from("subscriptions").select("stripe_customer_id").eq("user_id", user.id).maybeSingle();
    if (!subscription?.stripe_customer_id) return NextResponse.json({ error: "No billing profile found. Choose a paid plan first." }, { status: 404 });
    const origin = process.env.NEXT_PUBLIC_SITE_URL || new URL(req.url).origin;
    const portal = await stripe.billingPortal.sessions.create({ customer: subscription.stripe_customer_id, return_url: `${origin}/billing` });
    return NextResponse.json({ url: portal.url });
  } catch (error) {
    console.error("Stripe portal error", error);
    return NextResponse.json({ error: "Unable to open billing management." }, { status: 500 });
  }
}
