import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { OpportunityDetail } from "@/components/opportunities/opportunity-detail";
import type { Opportunity } from "@/lib/types";

export default async function JobPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const [{ data }, { data: saved }] = await Promise.all([
    supabase.from("opportunities").select("*, poster:profiles!opportunities_poster_id_fkey(id, username, display_name, avatar_url, is_verified, account_type, category, profession, bio)").eq("id", id).maybeSingle(),
    supabase.from("saved_items").select("item_id").eq("user_id", user!.id).eq("item_type", "opportunity").eq("item_id", id).maybeSingle(),
  ]);
  if (!data) notFound();
  return <OpportunityDetail item={data as unknown as Opportunity} initialSaved={!!saved} />;
}
