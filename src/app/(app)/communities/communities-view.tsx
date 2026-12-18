"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Layers, Lock, Plus, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState, ErrorState, ListSkeleton } from "@/components/ui/states";
import { Select } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { JoinButton, type Membership } from "@/components/social/join-button";
import { CreateCommunityDialog } from "@/components/communities/create-community-dialog";
import { useViewer } from "@/hooks/use-viewer";
import { COMMUNITY_CATEGORIES } from "@/lib/constants";
import { getBrowserClient } from "@/lib/supabase/client";
import { formatCount, safeSearchTerm } from "@/lib/utils";
import type { Community } from "@/lib/types";

type Row = Community & { membership: Membership };

function CommunityCard({ c }: { c: Row }) {
  return (
    <div className="card overflow-hidden">
      <Link href={`/communities/${c.slug}`} className="block h-20 bg-gradient-to-br from-primary/70 to-primary/30">
        {c.cover_url && <img src={c.cover_url} alt="" className="size-full object-cover" loading="lazy" />}
      </Link>
      <div className="space-y-2 p-4">
        <Link href={`/communities/${c.slug}`} className="flex items-center gap-1.5 font-bold hover:text-primary">
          <span className="truncate">{c.name}</span>{c.is_private && <Lock className="size-3.5 shrink-0 text-muted-foreground" aria-label="Private" />}
        </Link>
        <p className="line-clamp-2 min-h-10 text-sm text-muted-foreground">{c.description || "No description yet."}</p>
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs text-muted-foreground">{formatCount(c.member_count)} member{c.member_count === 1 ? "" : "s"}{c.category ? ` · ${c.category}` : ""}</span>
          <JoinButton communityId={c.id} isPrivate={c.is_private} initial={c.membership} />
        </div>
      </div>
    </div>
  );
}

export function CommunitiesView() {
  const { me } = useViewer();
  const [rows, setRows] = useState<Row[] | null>(null);
  const [error, setError] = useState(false);
  const [q, setQ] = useState("");
  const [category, setCategory] = useState("");
  const [creating, setCreating] = useState(false);

  const load = useCallback(async () => {
    const supabase = getBrowserClient();
    let query = supabase.from("communities").select("*").order("member_count", { ascending: false }).limit(60);
    const term = safeSearchTerm(q);
    if (term) query = query.or(`name.ilike.%${term}%,description.ilike.%${term}%`);
    if (category) query = query.eq("category", category);
    const [list, mine] = await Promise.all([query, supabase.from("community_members").select("community_id, status").eq("user_id", me.id)]);
    if (list.error || mine.error) return setError(true);
    setError(false);
    const map = new Map((mine.data ?? []).map((m) => [m.community_id, m.status === "pending" ? "pending" : m.status === "active" ? "member" : "none"]));
    setRows(((list.data ?? []) as Community[]).map((c) => ({ ...c, membership: (map.get(c.id) as Membership) ?? "none" })));
  }, [q, category, me.id]);

  useEffect(() => {
    const t = setTimeout(load, 250);
    return () => clearTimeout(t);
  }, [load]);

  const yours = rows?.filter((r) => r.membership === "member") ?? [];
  const grid = (list: Row[]) => <div className="grid gap-3 sm:grid-cols-2">{list.map((c) => <CommunityCard key={c.id} c={c} />)}</div>;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        <div className="relative min-w-48 flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <input value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search communities" placeholder="Search communities" className="h-10 w-full rounded-xl border border-border bg-surface pl-10 pr-3 text-sm focus-visible:border-primary" />
        </div>
        <Select aria-label="Category" value={category} onChange={(e) => setCategory(e.target.value)} className="w-40"><option value="">All categories</option>{COMMUNITY_CATEGORIES.map((c) => <option key={c}>{c}</option>)}</Select>
        <Button onClick={() => setCreating(true)}><Plus /> Create</Button>
      </div>
      {error ? <div className="card"><ErrorState onRetry={load} /></div> : !rows ? <div className="card p-4"><ListSkeleton rows={4} /></div> : (
        <Tabs defaultValue="discover">
          <TabsList className="card rounded-b-none border-b-0 px-1"><TabsTrigger value="discover">Discover</TabsTrigger><TabsTrigger value="yours">Your communities ({yours.length})</TabsTrigger></TabsList>
          <TabsContent value="discover" className="mt-3">{rows.length === 0 ? <div className="card"><EmptyState icon={<Layers />} title="No communities found" description="Be the first to start one." action={<Button onClick={() => setCreating(true)}>Create a community</Button>} /></div> : grid(rows)}</TabsContent>
          <TabsContent value="yours" className="mt-3">{yours.length === 0 ? <div className="card"><EmptyState icon={<Layers />} title="You have not joined any communities" description="Join one from Discover to see its discussions in your feed." /></div> : grid(yours)}</TabsContent>
        </Tabs>
      )}
      {creating && <CreateCommunityDialog onClose={() => setCreating(false)} />}
    </div>
  );
}
