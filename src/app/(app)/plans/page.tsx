import { PageHeader } from "@/components/layout/page-header";
import { createClient } from "@/lib/supabase/server";
import { PlansClient } from "./plans-client";

export default async function PlansPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const { data } = await supabase.from("subscriptions").select("tier,status,current_period_end").eq("user_id", user!.id).maybeSingle();
  return <div className="mx-auto w-full max-w-6xl space-y-5 px-3 py-4 pb-24 sm:px-4 lg:pb-8"><PageHeader title="Plans & billing" description="Choose the membership that matches how you want to connect and grow." /><PlansClient currentTier={(data?.tier ?? "free") as "free" | "premium" | "premium_plus"} status={data?.status ?? null} periodEnd={data?.current_period_end ?? null} /></div>;
}
