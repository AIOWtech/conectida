"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Calendar, Hash, Layers, Search, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Avatar, VerifiedBadge } from "@/components/ui/avatar";
import { EmptyState, ErrorState, ListSkeleton } from "@/components/ui/states";
import { Select } from "@/components/ui/input";
import { Feed } from "@/components/feed/feed";
import { FollowButton } from "@/components/social/follow-button";
import { JoinButton, type Membership } from "@/components/social/join-button";
import { PersonRow } from "@/components/social/person-row";
import { useViewer } from "@/hooks/use-viewer";
import { followingSet, PERSON_COLUMNS } from "@/lib/data/people";
import { getBrowserClient } from "@/lib/supabase/client";
import { cn, formatCount, formatEventDate, safeSearchTerm } from "@/lib/utils";
import type { Community, EventItem, PersonLite } from "@/lib/types";

const TYPES = [
  { value: "all", label: "Top" },
  { value: "people", label: "People" },
  { value: "organisations", label: "Organisations" },
  { value: "posts", label: "Posts" },
  { value: "videos", label: "Videos" },
  { value: "communities", label: "Communities" },
  { value: "topics", label: "Topics" },
  { value: "events", label: "Events" },
] as const;

type Results = {
  people: (PersonLite & { following: boolean })[];
  communities: (Community & { membership: Membership })[];
  topics: { topic: string; count: number }[];
  events: EventItem[];
};

export function SearchView({ q, type }: { q: string; type: string }) {
  const router = useRouter();
  const { me } = useViewer();
  const [input, setInput] = useState(q);
  const [accountFilter, setAccountFilter] = useState("any");
  const [sort, setSort] = useState<"recent" | "top">("recent");
  const [data, setData] = useState<Results | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);

  const term = safeSearchTerm(q.replace(/^#/, ""));
  const isTag = q.startsWith("#");
  const effectiveType = isTag && (type === "all" || type === "posts") ? "posts" : type;
  const usesFeed = effectiveType === "posts" || effectiveType === "videos";

  function go(nextType: string, nextQ = input) {
    router.replace(`/search?q=${encodeURIComponent(nextQ.trim())}&type=${nextType}`);
  }

  useEffect(() => {
    if (!term || usesFeed) { setData(null); return; }
    let cancelled = false;
    (async () => {
      setLoading(true);
      setError(false);
      const supabase = getBrowserClient();
      const like = `%${term}%`;
      const wants = (t: string) => effectiveType === "all" || effectiveType === t;
      const limit = effectiveType === "all" ? 4 : 20;
      try {
        const peopleType = effectiveType === "organisations" ? "organisation" : accountFilter !== "any" ? accountFilter : null;
        const [people, communities, topics, events, mine] = await Promise.all([
          wants("people") || wants("organisations")
            ? (() => {
                let qy = supabase.from("profiles").select(PERSON_COLUMNS).eq("onboarded", true).neq("id", me.id).or(`display_name.ilike.${like},username.ilike.${like},profession.ilike.${like}`).limit(limit);
                if (peopleType) qy = qy.eq("account_type", peopleType);
                return qy;
              })()
            : Promise.resolve({ data: [] as any[], error: null }),
          wants("communities") ? supabase.from("communities").select("*").or(`name.ilike.${like},description.ilike.${like}`).order("member_count", { ascending: false }).limit(limit) : Promise.resolve({ data: [] as any[], error: null }),
          wants("topics") ? supabase.from("post_topics").select("topic").ilike("topic", like).limit(200) : Promise.resolve({ data: [] as any[], error: null }),
          wants("events") ? supabase.from("events").select("*").ilike("title", like).gte("starts_at", new Date().toISOString()).order("starts_at").limit(limit) : Promise.resolve({ data: [] as any[], error: null }),
          supabase.from("community_members").select("community_id, status").eq("user_id", me.id),
        ]);
        if (people.error || communities.error || topics.error || events.error) throw new Error("search failed");
        const follows = await followingSet(supabase, me.id, (people.data ?? []).map((p: any) => p.id));
        const memberMap = new Map((mine.data ?? []).map((m: any) => [m.community_id, m.status === "pending" ? "pending" : "member"]));
        const counts = new Map<string, number>();
        (topics.data ?? []).forEach((t: any) => counts.set(t.topic, (counts.get(t.topic) ?? 0) + 1));
        if (cancelled) return;
        setData({
          people: (people.data ?? []).map((p: any) => ({ ...p, following: follows.has(p.id) })),
          communities: (communities.data ?? []).map((c: any) => ({ ...c, membership: (memberMap.get(c.id) as Membership) ?? "none" })),
          topics: [...counts.entries()].map(([topic, count]) => ({ topic, count })).sort((a, b) => b.count - a.count).slice(0, limit),
          events: (events.data ?? []) as EventItem[],
        });
      } catch {
        if (!cancelled) setError(true);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [term, effectiveType, accountFilter, usesFeed, me.id, attempt]);

  const empty = data && !data.people.length && !data.communities.length && !data.topics.length && !data.events.length;

  return (
    <div className="space-y-3">
      <form role="search" onSubmit={(e) => { e.preventDefault(); if (input.trim()) go(type); }} className="relative">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <input
          autoFocus={!q}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          aria-label="Search Conectida"
          placeholder="Search people, posts, communities, topics, events…"
          className="h-11 w-full rounded-2xl border border-border bg-surface pl-10 pr-4 text-sm focus-visible:border-primary"
        />
      </form>

      <div className="scroll-hide -mx-1 flex gap-1.5 overflow-x-auto px-1" role="tablist" aria-label="Search categories">
        {TYPES.map((t) => (
          <button key={t.value} role="tab" aria-selected={effectiveType === t.value} onClick={() => go(t.value, q)} disabled={!q}
            className={cn("shrink-0 rounded-full border px-3.5 py-1.5 text-sm font-semibold transition-colors disabled:opacity-50", effectiveType === t.value ? "border-primary bg-primary text-primary-foreground" : "border-border bg-surface hover:bg-muted")}>
            {t.label}
          </button>
        ))}
      </div>

      {effectiveType === "people" && (
        <div className="flex items-center gap-2 text-sm">
          <label htmlFor="acct" className="text-muted-foreground">Account type</label>
          <Select id="acct" value={accountFilter} onChange={(e) => setAccountFilter(e.target.value)} className="w-40">
            <option value="any">Any</option><option value="personal">Personal</option><option value="creator">Creator</option><option value="organisation">Organisation</option>
          </Select>
        </div>
      )}
      {effectiveType === "posts" && (
        <div className="flex items-center gap-2 text-sm">
          <label htmlFor="sort" className="text-muted-foreground">Sort by</label>
          <Select id="sort" value={sort} onChange={(e) => setSort(e.target.value as "recent" | "top")} className="w-40">
            <option value="recent">Most recent</option><option value="top">Top</option>
          </Select>
        </div>
      )}

      {!term ? (
        <div className="card"><EmptyState icon={<Search />} title="Search Conectida" description="Find people, organisations, posts, videos, communities, topics and events. Start a search with # to browse a topic." /></div>
      ) : usesFeed ? (
        <Feed key={`${effectiveType}-${term}-${sort}-${isTag}`} query={{ ...(isTag ? { topic: term } : { search: term }), videoOnly: effectiveType === "videos", sort }} empty={<EmptyState icon={<Search />} title="No posts found" description={`Nothing matched "${q}".`} />} />
      ) : loading ? (
        <div className="card p-4"><ListSkeleton rows={5} /></div>
      ) : error ? (
        <div className="card"><ErrorState onRetry={() => setAttempt((n) => n + 1)} /></div>
      ) : empty ? (
        <div className="card"><EmptyState icon={<Search />} title="No results" description={`Nothing matched "${q}". Check the spelling or try a broader term.`} /></div>
      ) : data ? (
        <div className="space-y-3">
          {data.people.length > 0 && (
            <section className="card space-y-3 p-4" aria-label="People">
              <h2 className="flex items-center gap-2 text-sm font-bold"><Users className="size-4 text-primary" />{effectiveType === "organisations" ? "Organisations" : "People"}</h2>
              {data.people.map((p) => <PersonRow key={p.id} person={p} action={<FollowButton userId={p.id} initialFollowing={p.following} />} />)}
              {effectiveType === "all" && <Link href={`/search?q=${encodeURIComponent(q)}&type=people`} className="block text-sm font-semibold text-primary hover:underline">See all people</Link>}
            </section>
          )}
          {data.communities.length > 0 && (
            <section className="card space-y-3 p-4" aria-label="Communities">
              <h2 className="flex items-center gap-2 text-sm font-bold"><Layers className="size-4 text-primary" />Communities</h2>
              {data.communities.map((c) => (
                <div key={c.id} className="flex items-center gap-3">
                  <Link href={`/communities/${c.slug}`} className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold">{c.name}</span>
                    <span className="block truncate text-xs text-muted-foreground">{formatCount(c.member_count)} members{c.is_private ? " · Private" : ""}</span>
                  </Link>
                  <JoinButton communityId={c.id} isPrivate={c.is_private} initial={c.membership} />
                </div>
              ))}
            </section>
          )}
          {data.topics.length > 0 && (
            <section className="card space-y-2 p-4" aria-label="Topics">
              <h2 className="flex items-center gap-2 text-sm font-bold"><Hash className="size-4 text-primary" />Topics</h2>
              <div className="flex flex-wrap gap-2">
                {data.topics.map((t) => (
                  <Link key={t.topic} href={`/search?q=${encodeURIComponent("#" + t.topic)}&type=posts`} className="rounded-full bg-muted px-3 py-1.5 text-sm font-semibold hover:bg-primary/10 hover:text-primary">
                    #{t.topic} <span className="font-normal text-muted-foreground">{t.count}</span>
                  </Link>
                ))}
              </div>
            </section>
          )}
          {data.events.length > 0 && (
            <section className="card space-y-3 p-4" aria-label="Events">
              <h2 className="flex items-center gap-2 text-sm font-bold"><Calendar className="size-4 text-primary" />Upcoming events</h2>
              {data.events.map((e) => (
                <Link key={e.id} href={`/events/${e.id}`} className="block">
                  <span className="block truncate text-sm font-semibold">{e.title}</span>
                  <span className="block text-xs text-muted-foreground">{formatEventDate(e.starts_at)}{e.is_online ? " · Online" : e.location ? ` · ${e.location}` : ""}</span>
                </Link>
              ))}
            </section>
          )}
          {effectiveType === "all" && (
            <Button variant="outline" className="w-full" onClick={() => go("posts", q)}>Search posts for &ldquo;{q}&rdquo;</Button>
          )}
        </div>
      ) : null}
    </div>
  );
}
