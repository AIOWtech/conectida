"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { BadgeCheck, BarChart3, Check, Crown, Gem, Megaphone, Sparkles, Users, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";

type Tier = "free" | "premium" | "premium_plus";
type Props = { currentTier: Tier; status: string | null; periodEnd: string | null };

const plans = [
  { id: "free" as const, name: "Free", price: "$0", note: "For getting started", icon: Users, features: ["Global feed and communities", "Connect, follow and message", "Create posts, stories and events", "Standard discovery and reach"] },
  { id: "premium" as const, name: "Premium", price: "$2.99", note: "For people ready to grow", icon: Crown, featured: true, features: ["Everything in Free", "Premium verified badge", "Access to Conectida AI tools", "Enhanced discovery and reach", "1 post boost credit each month", "Creator profile insights"] },
  { id: "premium_plus" as const, name: "Premium Plus", price: "$7.99", note: "For creators and ambitious teams", icon: Gem, features: ["Everything in Premium", "5 post boost credits each month", "Priority discovery placement", "Advanced audience analytics", "Premium profile themes and highlights", "Priority support queue"] },
];

export function PlansClient({ currentTier, status, periodEnd }: Props) {
  const [busy, setBusy] = React.useState<string | null>(null);
  const [error, setError] = React.useState("");
  const router = useRouter();
  async function startCheckout(tier: Exclude<Tier, "free">) {
    setBusy(tier); setError("");
    try {
      const response = await fetch("/api/stripe/checkout", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ tier }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not start checkout.");
      window.location.assign(data.url);
    } catch (e) { setError(e instanceof Error ? e.message : "Something went wrong."); setBusy(null); }
  }
  async function manageBilling() {
    setBusy("portal"); setError("");
    try {
      const response = await fetch("/api/stripe/portal", { method: "POST" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not open billing.");
      window.location.assign(data.url);
    } catch (e) { setError(e instanceof Error ? e.message : "Something went wrong."); setBusy(null); }
  }
  return <div className="space-y-8">
    <section className="overflow-hidden rounded-3xl border border-border bg-gradient-to-br from-primary/15 via-surface to-accent/10 p-6 sm:p-9">
      <div className="flex items-center gap-2 text-sm font-semibold text-primary"><Sparkles className="size-4" /> CONECTIDA MEMBERSHIPS</div>
      <h1 className="mt-3 max-w-2xl text-3xl font-bold tracking-tight sm:text-4xl">Make every connection count.</h1>
      <p className="mt-3 max-w-2xl text-muted-foreground">Unlock more ways to grow your audience, create with AI and stand out across the global community.</p>
      <div className="mt-5 flex flex-wrap items-center gap-3 text-sm"><span className="rounded-full bg-surface px-3 py-1.5 font-semibold">Current plan: {currentTier === "premium_plus" ? "Premium Plus" : currentTier === "premium" ? "Premium" : "Free"}</span>{status && <span className="text-muted-foreground capitalize">Status: {status.replaceAll("_"," ")}</span>}</div>
      {periodEnd && <p className="mt-2 text-xs text-muted-foreground">Current period ends {new Date(periodEnd).toLocaleDateString()}</p>}
    </section>
    {error && <p role="alert" className="rounded-xl border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">{error}</p>}
    <div className="grid gap-4 lg:grid-cols-3">
      {plans.map((plan) => { const Icon = plan.icon; const selected = currentTier === plan.id && status && ["active","trialing"].includes(status); return <article key={plan.id} className={`relative flex flex-col rounded-2xl border p-5 ${plan.featured ? "border-primary bg-primary/[0.04] shadow-lg shadow-primary/10" : "border-border bg-surface"}`}>
        {plan.featured && <span className="absolute -top-3 left-5 rounded-full bg-primary px-3 py-1 text-xs font-bold text-primary-foreground">MOST POPULAR</span>}
        <div className="flex items-center gap-2"><span className="flex size-10 items-center justify-center rounded-xl bg-muted"><Icon className="size-5" /></span><h2 className="text-xl font-bold">{plan.name}</h2></div>
        <p className="mt-3 text-sm text-muted-foreground">{plan.note}</p>
        <p className="mt-4 text-4xl font-extrabold tracking-tight">{plan.price}<span className="ml-1 text-sm font-medium text-muted-foreground">{plan.id === "free" ? " forever" : "/ month"}</span></p>
        <ul className="my-6 flex-1 space-y-3">{plan.features.map((feature) => <li key={feature} className="flex items-start gap-2 text-sm"><Check className="mt-0.5 size-4 shrink-0 text-primary" />{feature}</li>)}</ul>
        {plan.id === "free" ? <Button variant="outline" disabled>{currentTier === "free" ? "Your current plan" : "Free plan"}</Button> : <Button disabled={busy !== null || Boolean(selected)} onClick={() => startCheckout(plan.id)}>{busy === plan.id ? "Opening secure checkout…" : selected ? "Your current plan" : currentTier === "free" ? `Get ${plan.name}` : `Switch to ${plan.name}`}</Button>}
      </article>; })}
    </div>
    {currentTier !== "free" && <section className="flex flex-col gap-3 rounded-2xl border border-border bg-surface p-5 sm:flex-row sm:items-center sm:justify-between"><div><h2 className="font-semibold">Manage your subscription</h2><p className="text-sm text-muted-foreground">Update your payment method, view invoices or cancel your plan securely through Stripe.</p></div><Button variant="outline" disabled={busy !== null} onClick={manageBilling}>{busy === "portal" ? "Opening…" : "Manage billing"}</Button></section>}
    <p className="text-center text-xs leading-5 text-muted-foreground">Prices are shown in USD. Stripe Checkout can automatically present an estimated local-currency amount where supported. Exchange rates and local payment methods are provided by Stripe.</p>
  </div>;
}
