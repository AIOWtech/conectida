import Link from "next/link";
import { Briefcase, Calendar, Hash, Layers, Users } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { Skeleton } from "@/components/ui/states";
import { FollowButton } from "@/components/social/follow-button";
import { JoinButton } from "@/components/social/join-button";
import { PersonRow } from "@/components/social/person-row";
import { formatEventDate, formatCount } from "@/lib/utils";
import type { Community, EventItem, Opportunity, PersonLite } from "@/lib/types";

function Section({ title, icon, href, children }: { title: string; icon: React.ReactNode; href?: string; children: React.ReactNode }) {
  return (
    <section className="card p-4">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="flex items-center gap-2 text-sm font-bold [&_svg]:size-4 [&_svg]:text-primary">{icon}{title}</h2>
        {href && <Link href={href} className="text-xs font-semibold text-primary hover:underline">See all</Link>}
      </div>
      {children}
    </section>
  );
}

export function RightRailSkeleton() {
  return (
    <>
      {[0, 1, 2].map((i) => (
        <div key={i} className="card space-y-3 p-4">
          <Skeleton className="h-4 w-1/3" />
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
        </div>
      ))}
    </>
  );
}

export async function RightRail() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const [topics, people, myCommunities, communities, events, opps] = await Promise.all([
    supabase.from("trending_topics").select("topic, post_count").limit(5),
    supabase.rpc("suggested_people", { lim: 4 }),
    supabase.from("community_members").select("community_id").eq("user_id", user.id),
    supabase.from("communities").select("*").eq("is_private", false).order("member_count", { ascending: false }).limit(12),
    supabase.from("events").select("*").gte("starts_at", new Date().toISOString()).order("starts_at").limit(3),
    supabase.from("opportunities").select("*, poster:profiles!opportunities_poster_id_fkey(id, username, display_name, avatar_url, is_verified, account_type)").eq("is_open", true).order("created_at", { ascending: false }).limit(3),
  ]);

  const joined = new Set((myCommunities.data ?? []).map((m) => m.community_id));
  const recommended = ((communities.data ?? []) as Community[]).filter((c) => !joined.has(c.id)).slice(0, 3);
  const suggested = (people.data ?? []) as (PersonLite & { mutual_count: number })[];
  const upcoming = (events.data ?? []) as EventItem[];
  const opportunities = (opps.data ?? []) as unknown as Opportunity[];
  const trending = topics.data ?? [];

  return (
    <>
      <Section title="Trending topics" icon={<Hash />} href="/explore">
        {trending.length === 0 ? (
          <p className="text-sm text-muted-foreground">Topics appear here as people use #hashtags in posts.</p>
        ) : (
          <ul className="space-y-2.5">
            {trending.map((t) => (
              <li key={t.topic}>
                <Link href={`/search?q=${encodeURIComponent("#" + t.topic)}&type=posts`} className="group block">
                  <span className="text-sm font-semibold group-hover:text-primary">#{t.topic}</span>
                  <span className="block text-xs text-muted-foreground">{formatCount(t.post_count)} posts this week</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Section>

      <Section title="Suggested connections" icon={<Users />} href="/connections">
        {suggested.length === 0 ? (
          <p className="text-sm text-muted-foreground">No suggestions yet. They appear as more people join.</p>
        ) : (
          <div className="space-y-3">
            {suggested.map((p) => (
              <PersonRow
                key={p.id}
                person={p}
                subtitle={p.mutual_count > 0 ? `${p.mutual_count} mutual connection${p.mutual_count > 1 ? "s" : ""}` : undefined}
                action={<FollowButton userId={p.id} initialFollowing={false} />}
              />
            ))}
          </div>
        )}
      </Section>

      <Section title="Recommended communities" icon={<Layers />} href="/communities">
        {recommended.length === 0 ? (
          <p className="text-sm text-muted-foreground">Nothing new to recommend right now.</p>
        ) : (
          <div className="space-y-3">
            {recommended.map((c) => (
              <div key={c.id} className="flex items-center gap-3">
                <Link href={`/communities/${c.slug}`} className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold">{c.name}</span>
                  <span className="block text-xs text-muted-foreground">{formatCount(c.member_count)} members</span>
                </Link>
                <JoinButton communityId={c.id} isPrivate={c.is_private} initial="none" />
              </div>
            ))}
          </div>
        )}
      </Section>

      <Section title="Upcoming events" icon={<Calendar />} href="/events">
        {upcoming.length === 0 ? (
          <p className="text-sm text-muted-foreground">No upcoming events yet.</p>
        ) : (
          <ul className="space-y-3">
            {upcoming.map((e) => (
              <li key={e.id}>
                <Link href={`/events/${e.id}`} className="group block">
                  <span className="block truncate text-sm font-semibold group-hover:text-primary">{e.title}</span>
                  <span className="block text-xs text-muted-foreground">{formatEventDate(e.starts_at)}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Section>

      <Section title="Relevant opportunities" icon={<Briefcase />} href="/jobs">
        {opportunities.length === 0 ? (
          <p className="text-sm text-muted-foreground">No open opportunities yet.</p>
        ) : (
          <ul className="space-y-3">
            {opportunities.map((o) => (
              <li key={o.id}>
                <Link href={`/jobs/${o.id}`} className="group block">
                  <span className="block truncate text-sm font-semibold group-hover:text-primary">{o.title}</span>
                  <span className="block truncate text-xs text-muted-foreground">{o.poster?.display_name}{o.is_remote ? " · Remote" : o.location ? ` · ${o.location}` : ""}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Section>

      <p className="px-2 text-xs text-muted-foreground">Conectida by AIOWtech · One world. Every voice. Unlimited connections.</p>
    </>
  );
}
