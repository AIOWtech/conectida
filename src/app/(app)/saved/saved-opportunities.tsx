"use client";

import { useEffect, useState } from "react";
import { OpportunityCard } from "@/components/opportunities/opportunity-card";
import { useViewer } from "@/hooks/use-viewer";
import { getBrowserClient } from "@/lib/supabase/client";
import type { Opportunity } from "@/lib/types";

export function SavedOpportunities() {
  const { me } = useViewer();
  const [items, setItems] = useState<Opportunity[]>([]);

  useEffect(() => {
    (async () => {
      const supabase = getBrowserClient();
      const { data: saved } = await supabase.from("saved_items").select("item_id").eq("user_id", me.id).eq("item_type", "opportunity");
      const ids = (saved ?? []).map((s) => s.item_id);
      if (!ids.length) return setItems([]);
      const { data } = await supabase
        .from("opportunities")
        .select("*, poster:profiles!opportunities_poster_id_fkey(id, username, display_name, avatar_url, is_verified, account_type)")
        .in("id", ids);
      setItems((data ?? []) as unknown as Opportunity[]);
    })();
  }, [me.id]);

  if (items.length === 0) return null;
  return (
    <section aria-label="Saved opportunities" className="space-y-3">
      <h2 className="text-base font-bold">Saved opportunities</h2>
      {items.map((o) => <OpportunityCard key={o.id} item={o} initialSaved />)}
    </section>
  );
}
