import Stripe from "stripe";

export const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  appInfo: { name: "Conectida", version: "1.0.0" },
});

export const PLAN_DETAILS = {
  premium: { name: "Conectida Premium", amount: 299, label: "$2.99", boosts: 1 },
  premium_plus: { name: "Conectida Premium Plus", amount: 799, label: "$7.99", boosts: 5 },
} as const;

export type PaidTier = keyof typeof PLAN_DETAILS;
