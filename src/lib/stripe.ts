import Stripe from "stripe";

let stripeClient: Stripe | undefined;

// Initialize Stripe only when a request actually uses it. This keeps builds
// working in CI and preview environments where production secrets are absent.
export const stripe = new Proxy({} as Stripe, {
  get(_target, property) {
    const secretKey = process.env.STRIPE_SECRET_KEY;
    if (!secretKey) throw new Error("STRIPE_SECRET_KEY is not configured.");
    stripeClient ??= new Stripe(secretKey, {
      appInfo: { name: "Conectida", version: "1.0.0" },
    });
    const value = Reflect.get(stripeClient, property, stripeClient);
    return typeof value === "function" ? value.bind(stripeClient) : value;
  },
});

export const PLAN_DETAILS = {
  premium: { name: "Conectida Premium", amount: 299, label: "$2.99", boosts: 1 },
  premium_plus: { name: "Conectida Premium Plus", amount: 799, label: "$7.99", boosts: 5 },
} as const;

export type PaidTier = keyof typeof PLAN_DETAILS;
