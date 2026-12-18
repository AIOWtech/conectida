import Link from "next/link";
import { Flame, Hash, Layers, Users } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { PageHeader } from "@/components/layout/page-header";
import { EmptyState } from "@/components/ui/states";
import { Feed } from "@/components/feed/feed";
import { FollowButton } from "@/components/social/follow-button";
import { JoinButton } from "@/components/social/join-button";
import { PersonCard } from "@/components/social/person-card";
import { formatCount } from "@/lib/utils";
import type { Community, PersonLite } from "@/lib/types";

export default async function ExplorePage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const [topics, people, communities, mine] = await Promise.all([
    supabase.from("trending_topics").select("topic, post_count").limit(12),
    supabase.rpc("suggested_people", { lim: 8 }),
    supabase.from("communities").select("*").eq("is_private", false).order("member_count", { ascending: false }).limit(8),
    supabase.from("community_members").select("community_id").eq("user_id", user!.id),
  ]);
  const joined = new Set((mine.data ?? []).map((m) => m.community_id));
  const suggested = (people.data ?? []) as (PersonLite & { mutual_count: number })[];
  const list = ((communities.data ?? []) as Community[]).filter((c) => !joined.has(c.id)).slice(0, 4);

  return (
    <div className="space-y-5">
      <PageHeader title="Explore" description="Trending topics, people and communities from across Conectida." />

      <section aria-label="Trending topics" className="card p-4">
        <h2 className="mb-3 flex items-center gap-2 text-sm font-bold"><Hash className="size-4 text-primary" />Trending topics</h2>
        {(topics.data ?? []).length === 0 ? (
          <p className="text-sm text-muted-foreground">Topics appear here as people add #hashtags to their posts.</p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {(topics.data ?? []).map((t) => (
              <Link key={t.topic} href={`/search?q=${encodeURIComponent("#" + t.topic)}&type=posts`} className="rounded-full bg-muted px-3 py-1.5 text-sm font-semibold hover:bg-primary/10 hover:text-primary">
                #{t.topic} <span className="font-normal text-muted-foreground">{formatCount(t.post_count)}</span>
              </Link>
            ))}
          </div>
        )}
      </section>

      {suggested.length > 0 && (
        <section aria-label="People to follow">
          <h2 className="mb-3 flex items-center gap-2 text-sm font-bold"><Users className="size-4 text-primary" />People to follow</h2>
          <div className="scroll-hide -mx-3 flex snap-x gap-3 overflow-x-auto px-3 pb-1 sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 md:grid-cols-4">
            {suggested.map((p) => (
              <div key={p.id} className="w-44 shrink-0 snap-start sm:w-auto">
                <PersonCard person={p} note={p.mutual_count > 0 ? `${p.mutual_count} mutual` : undefined} action={<FollowButton userId={p.id} initialFollowing={false} />} />
              </div>
            ))}
          </div>
        </section>
      )}

      {list.length > 0 && (
        <section aria-label="Communities to join" className="card p-4">
          <h2 className="mb-3 flex items-center gap-2 text-sm font-bold"><Layers className="size-4 text-primary" />Communities to join</h2>
          <div className="space-y-3">
            {list.map((c) => (
              <div key={c.id} className="flex items-center gap-3">
                <Link href={`/communities/${c.slug}`} className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold">{c.name}</span>
                  <span className="block truncate text-xs text-muted-foreground">{formatCount(c.member_count)} members{c.category ? ` · ${c.category}` : ""}</span>
                </Link>
                <JoinButton communityId={c.id} isPrivate={false} initial="none" />
              </div>
            ))}
          </div>
        </section>
      )}

      <section aria-label="Trending posts" className="space-y-3">
        <h2 className="flex items-center gap-2 text-sm font-bold"><Flame className="size-4 text-accent" />Trending now</h2>
        <Feed query={{ tab: "trending" }} empty={<EmptyState icon={<Flame />} title="Nothing is trending yet" description="Posts with the most engagement from the last two weeks show up here." />} />
      </section>
    </div>
  );
}
