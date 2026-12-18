"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Bookmark, ExternalLink, Flag, MapPin, Trash2 } from "lucide-react";
import { Avatar, VerifiedBadge } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";
import { FollowButton } from "@/components/social/follow-button";
import { ReportDialog } from "@/components/social/report-dialog";
import { useSaveOpportunity } from "./opportunity-card";
import { useViewer } from "@/hooks/use-viewer";
import { OPPORTUNITY_KINDS } from "@/lib/constants";
import { getBrowserClient } from "@/lib/supabase/client";
import { cn, errorMessage, timeAgo } from "@/lib/utils";
import type { Opportunity } from "@/lib/types";

export function OpportunityDetail({ item, initialSaved }: { item: Opportunity & { poster?: Opportunity["poster"] & { bio?: string } }; initialSaved: boolean }) {
  const { me } = useViewer();
  const { toast } = useToast();
  const router = useRouter();
  const { saved, toggle } = useSaveOpportunity(item.id, initialSaved);
  const [report, setReport] = useState(false);
  const [open, setOpen] = useState(item.is_open);
  const mine = item.poster_id === me.id;
  const kind = OPPORTUNITY_KINDS.find((k) => k.value === item.kind)?.label ?? item.kind;
  const expired = item.deadline && new Date(item.deadline) < new Date(new Date().toDateString());
  const closed = !open || !!expired;

  async function toggleOpen() {
    const { error } = await getBrowserClient().from("opportunities").update({ is_open: !open }).eq("id", item.id);
    if (error) return toast(errorMessage(error), "error");
    setOpen(!open);
    toast(open ? "Opportunity closed" : "Opportunity reopened");
  }
  async function remove() {
    if (!window.confirm("Delete this opportunity?")) return;
    const { error } = await getBrowserClient().from("opportunities").delete().eq("id", item.id);
    if (error) return toast(errorMessage(error), "error");
    router.replace("/jobs");
  }

  return (
    <div className="space-y-3">
      <Link href="/jobs" className="inline-flex items-center gap-1.5 text-sm font-semibold text-muted-foreground hover:text-foreground"><ArrowLeft className="size-4" /> All opportunities</Link>
      <article className="card space-y-4 p-4 sm:p-6">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h1 className="text-xl font-extrabold tracking-tight sm:text-2xl">{item.title}</h1>
            <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
              <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-semibold text-primary">{kind}</span>
              {(item.is_remote || item.location) && <span className="inline-flex items-center gap-1"><MapPin className="size-4" />{item.is_remote ? "Remote" : item.location}</span>}
              <span>Posted {timeAgo(item.created_at)} ago</span>
              {item.deadline && <span>Apply by {new Date(item.deadline).toLocaleDateString(undefined, { dateStyle: "medium" })}</span>}
              {closed && <span className="font-semibold text-danger">Closed</span>}
            </div>
          </div>
          <Button variant="ghost" size="icon" onClick={toggle} aria-pressed={saved} aria-label={saved ? "Remove from saved" : "Save opportunity"} className={cn(saved && "text-accent")}><Bookmark className={cn(saved && "fill-current")} /></Button>
        </div>
        <div className="flex flex-wrap gap-2">
          {!closed && <Button asChild size="lg"><a href={item.apply_url} target="_blank" rel="noopener noreferrer nofollow">Apply now <ExternalLink /></a></Button>}
          {mine ? (
            <><Button variant="outline" onClick={toggleOpen}>{open ? "Close applications" : "Reopen"}</Button><Button variant="ghost" onClick={remove}><Trash2 /> Delete</Button></>
          ) : <Button variant="ghost" onClick={() => setReport(true)}><Flag /> Report</Button>}
        </div>
        <p className="text-xs text-muted-foreground">Applications happen on the poster&apos;s own site. Never pay to apply, and be careful sharing personal information.</p>
        {item.description && <div><h2 className="mb-1 text-sm font-bold">About this opportunity</h2><p className="whitespace-pre-wrap text-sm">{item.description}</p></div>}
      </article>
      {item.poster && (
        <section className="card flex items-center gap-3 p-4" aria-label="Posted by">
          <Link href={`/profile/${item.poster.username}`} className="flex min-w-0 flex-1 items-center gap-3">
            <Avatar src={item.poster.avatar_url} name={item.poster.display_name} size="lg" className="rounded-xl" />
            <span className="min-w-0"><span className="flex items-center gap-1 font-bold">{item.poster.display_name}{item.poster.is_verified && <VerifiedBadge />}</span><span className="block truncate text-sm text-muted-foreground">{item.poster.category ?? item.poster.profession ?? `@${item.poster.username}`}</span></span>
          </Link>
          {!mine && <FollowButton userId={item.poster.id} initialFollowing={false} />}
        </section>
      )}
      <ReportDialog target={report ? { type: "opportunity", id: item.id } : null} onClose={() => setReport(false)} />
    </div>
  );
}
