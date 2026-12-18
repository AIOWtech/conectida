"use client";

import { useCallback, useEffect, useState } from "react";
import { Briefcase, Plus, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState, ErrorState, ListSkeleton } from "@/components/ui/states";
import { Select } from "@/components/ui/input";
import { OpportunityCard } from "@/components/opportunities/opportunity-card";
import { CreateOpportunityDialog } from "@/components/opportunities/create-opportunity-dialog";
import { useViewer } from "@/hooks/use-viewer";
import { OPPORTUNITY_KINDS } from "@/lib/constants";
import { getBrowserClient } from "@/lib/supabase/client";
import { safeSearchTerm } from "@/lib/utils";
import type { Opportunity } from "@/lib/types";

export function JobsView() {
  const { me } = useViewer();
  const [items, setItems] = useState<Opportunity[] | null>(null);
  const [savedIds, setSavedIds] = useState<Set<string>>(new Set());
  const [error, setError] = useState(false);
  const [q, setQ] = useState("");
  const [kind, setKind] = useState("");
  const [remote, setRemote] = useState(false);
  const [creating, setCreating] = useState(false);
  const canPost = me.account_type !== "personal";

  const load = useCallback(async () => {
    const supabase = getBrowserClient();
    let query = supabase.from("opportunities").select("*, poster:profiles!opportunities_poster_id_fkey(id, username, display_name, avatar_url, is_verified, account_type, category)").eq("is_open", true).order("created_at", { ascending: false }).limit(50);
    const term = safeSearchTerm(q);
    if (term) query = query.or(`title.ilike.%${term}%,description.ilike.%${term}%,location.ilike.%${term}%`);
    if (kind) query = query.eq("kind", kind);
    if (remote) query = query.eq("is_remote", true);
    const [list, saved] = await Promise.all([query, supabase.from("saved_items").select("item_id").eq("user_id", me.id).eq("item_type", "opportunity")]);
    if (list.error) return setError(true);
    setError(false);
    setSavedIds(new Set((saved.data ?? []).map((s) => s.item_id)));
    setItems((list.data ?? []) as unknown as Opportunity[]);
  }, [q, kind, remote, me.id]);

  useEffect(() => { const t = setTimeout(load, 250); return () => clearTimeout(t); }, [load]);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-48 flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <input value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search opportunities" placeholder="Title, skill or place" className="h-10 w-full rounded-xl border border-border bg-surface pl-10 pr-3 text-sm focus-visible:border-primary" />
        </div>
        <Select aria-label="Type" value={kind} onChange={(e) => setKind(e.target.value)} className="w-40"><option value="">All types</option>{OPPORTUNITY_KINDS.map((k) => <option key={k.value} value={k.value}>{k.label}</option>)}</Select>
        <label className="flex items-center gap-2 text-sm font-medium"><input type="checkbox" checked={remote} onChange={(e) => setRemote(e.target.checked)} className="size-4 accent-[hsl(var(--primary))]" /> Remote</label>
        {canPost && <Button onClick={() => setCreating(true)}><Plus /> Post</Button>}
      </div>
      {!canPost && <p className="rounded-xl bg-muted px-3.5 py-2.5 text-sm text-muted-foreground">Posting opportunities is available to Creator and Organisation accounts.</p>}
      {error ? <div className="card"><ErrorState onRetry={load} /></div> : !items ? <div className="card p-4"><ListSkeleton rows={4} /></div> : items.length === 0 ? (
        <div className="card"><EmptyState icon={<Briefcase />} title="No opportunities found" description="Try different filters, or check back as organisations post new roles." /></div>
      ) : (
        <div className="space-y-3">{items.map((o) => <OpportunityCard key={o.id} item={o} initialSaved={savedIds.has(o.id)} />)}</div>
      )}
      {creating && <CreateOpportunityDialog onClose={() => setCreating(false)} onCreated={load} />}
    </div>
  );
}
