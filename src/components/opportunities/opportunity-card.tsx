"use client";

import { useState } from "react";
import Link from "next/link";
import { Bookmark, ExternalLink, MapPin } from "lucide-react";
import { Avatar, VerifiedBadge } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";
import { useViewer } from "@/hooks/use-viewer";
import { OPPORTUNITY_KINDS } from "@/lib/constants";
import { getBrowserClient } from "@/lib/supabase/client";
import { cn, errorMessage, timeAgo } from "@/lib/utils";
import type { Opportunity } from "@/lib/types";

export function useSaveOpportunity(id: string, initial: boolean) {
  const { me } = useViewer();
  const { toast } = useToast();
  const [saved, setSaved] = useState(initial);
  async function toggle() {
    const next = !saved;
    setSaved(next);
    const supabase = getBrowserClient();
    const { error } = next
      ? await supabase.from("saved_items").insert({ user_id: me.id, item_type: "opportunity", item_id: id })
      : await supabase.from("saved_items").delete().eq("user_id", me.id).eq("item_type", "opportunity").eq("item_id", id);
    if (error && error.code !== "23505") {
      setSaved(!next);
      toast(errorMessage(error), "error");
    } else toast(next ? "Opportunity saved" : "Removed from saved");
  }
  return { saved, toggle };
}

export function OpportunityCard({ item, initialSaved = false }: { item: Opportunity; initialSaved?: boolean }) {
  const { saved, toggle } = useSaveOpportunity(item.id, initialSaved);
  const kind = OPPORTUNITY_KINDS.find((k) => k.value === item.kind)?.label ?? item.kind;
  const closed = !item.is_open || (item.deadline && new Date(item.deadline) < new Date(new Date().toDateString()));
  return (
    <article className="card p-4">
      <div className="flex items-start gap-3">
        {item.poster && <Link href={`/profile/${item.poster.username}`} aria-label={item.poster.display_name}><Avatar src={item.poster.avatar_url} name={item.poster.display_name} size="lg" className="rounded-xl" /></Link>}
        <div className="min-w-0 flex-1">
          <Link href={`/jobs/${item.id}`} className="block text-base font-bold leading-snug hover:text-primary">{item.title}</Link>
          <p className="flex items-center gap-1 text-sm text-muted-foreground">
            <span className="truncate">{item.poster?.display_name}</span>
            {item.poster?.is_verified && <VerifiedBadge className="size-3.5" />}
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
            <span className="rounded-full bg-primary/10 px-2 py-0.5 font-semibold text-primary">{kind}</span>
            {(item.is_remote || item.location) && <span className="inline-flex items-center gap-1"><MapPin className="size-3.5" />{item.is_remote ? "Remote" : item.location}</span>}
            <span>{timeAgo(item.created_at)}</span>
            {item.deadline && <span>Apply by {new Date(item.deadline).toLocaleDateString(undefined, { month: "short", day: "numeric" })}</span>}
            {closed && <span className="font-semibold text-danger">Closed</span>}
          </div>
        </div>
        <Button variant="ghost" size="icon-sm" onClick={toggle} aria-pressed={saved} aria-label={saved ? "Remove from saved" : "Save opportunity"} className={cn(saved && "text-accent")}><Bookmark className={cn(saved && "fill-current")} /></Button>
      </div>
      {item.description && <p className="mt-3 line-clamp-2 text-sm text-foreground/80">{item.description}</p>}
      <div className="mt-3 flex gap-2">
        <Button asChild size="sm" variant="outline"><Link href={`/jobs/${item.id}`}>Details</Link></Button>
        {!closed && <Button asChild size="sm"><a href={item.apply_url} target="_blank" rel="noopener noreferrer nofollow">Apply <ExternalLink /></a></Button>}
      </div>
    </article>
  );
}
