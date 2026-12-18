import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { CommunityView } from "@/components/communities/community-view";
import type { Community } from "@/lib/types";

export default async function CommunityPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!/^[a-z0-9-]{3,40}$/.test(slug)) notFound();
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const { data: community } = await supabase.from("communities").select("*").eq("slug", slug).maybeSingle<Community>();
  if (!community) notFound();
  const { data: mine } = await supabase.from("community_members").select("role, status").eq("community_id", community.id).eq("user_id", user!.id).maybeSingle();
  return <CommunityView community={community} role={(mine?.role as any) ?? null} status={(mine?.status as any) ?? null} />;
}
