"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Check, ShieldCheck, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState, ErrorState, ListSkeleton } from "@/components/ui/states";
import { useToast } from "@/components/ui/toast";
import { PersonRow } from "@/components/social/person-row";
import { PERSON_COLUMNS } from "@/lib/data/people";
import { getBrowserClient } from "@/lib/supabase/client";
import { errorMessage, timeAgo } from "@/lib/utils";
import type { PersonLite } from "@/lib/types";

type Pending = { user_id: string; person: PersonLite };
type Report = { id: string; target_type: string; target_id: string; reason: string; details: string | null; created_at: string };

export function ModerationPanel({ communityId, myRole }: { communityId: string; myRole: string }) {
  const { toast } = useToast();
  const [pending, setPending] = useState<Pending[] | null>(null);
  const [reports, setReports] = useState<Report[]>([]);
  const [error, setError] = useState(false);

  const load = useCallback(async () => {
    const supabase = getBrowserClient();
    const [p, r] = await Promise.all([
      supabase.from("community_members").select(`user_id, person:profiles!community_members_user_id_fkey(${PERSON_COLUMNS})`).eq("community_id", communityId).eq("status", "pending"),
      supabase.from("reports").select("id, target_type, target_id, reason, details, created_at").eq("community_id", communityId).eq("status", "open").order("created_at", { ascending: false }).limit(50),
    ]);
    if (p.error || r.error) return setError(true);
    setError(false);
    setPending((p.data ?? []) as unknown as Pending[]);
    setReports((r.data ?? []) as Report[]);
  }, [communityId]);
  useEffect(() => { load(); }, [load]);

  async function decide(m: Pending, approve: boolean) {
    const supabase = getBrowserClient();
    const { error } = approve
      ? await supabase.from("community_members").update({ status: "active" }).eq("community_id", communityId).eq("user_id", m.user_id)
      : await supabase.from("community_members").delete().eq("community_id", communityId).eq("user_id", m.user_id);
    if (error) return toast(errorMessage(error), "error");
    toast(approve ? "Member approved" : "Request declined");
    load();
  }

  async function resolve(r: Report, action: "dismissed" | "actioned", removeContent = false) {
    const supabase = getBrowserClient();
    if (removeContent) {
      const table = r.target_type === "post" ? "posts" : r.target_type === "comment" ? "comments" : null;
      if (table) {
        const { error } = await supabase.from(table).delete().eq("id", r.target_id);
        if (error) return toast(errorMessage(error), "error");
      }
    }
    const { error } = await supabase.from("reports").update({ status: action }).eq("id", r.id);
    if (error) return toast(errorMessage(error), "error");
    toast(action === "dismissed" ? "Report dismissed" : "Action recorded");
    load();
  }

  if (error) return <div className="card"><ErrorState onRetry={load} /></div>;
  if (!pending) return <div className="card p-4"><ListSkeleton /></div>;

  return (
    <div className="space-y-3">
      <section className="card space-y-3 p-4" aria-label="Join requests">
        <h2 className="text-sm font-bold">Join requests</h2>
        {pending.length === 0 ? <p className="text-sm text-muted-foreground">No requests waiting.</p> : pending.map((m) => (
          <PersonRow key={m.user_id} person={m.person} action={<div className="flex gap-1.5"><Button size="sm" onClick={() => decide(m, true)}><Check /> Approve</Button><Button size="sm" variant="outline" aria-label="Decline" onClick={() => decide(m, false)}><X /></Button></div>} />
        ))}
      </section>
      <section className="card space-y-3 p-4" aria-label="Reports">
        <h2 className="text-sm font-bold">Reported content</h2>
        {reports.length === 0 ? <EmptyState icon={<ShieldCheck />} title="No open reports" description="Reports from members appear here for review." className="py-6" /> : reports.map((r) => (
          <div key={r.id} className="rounded-xl border border-border p-3">
            <p className="text-sm"><strong className="capitalize">{r.target_type}</strong> reported for <strong>{r.reason}</strong> · {timeAgo(r.created_at)}</p>
            {r.details && <p className="mt-1 text-sm text-muted-foreground">&ldquo;{r.details}&rdquo;</p>}
            <div className="mt-2 flex flex-wrap gap-2">
              {r.target_type === "post" && <Button asChild size="sm" variant="outline"><Link href={`/post/${r.target_id}`}>View post</Link></Button>}
              {(r.target_type === "post" || r.target_type === "comment") && <Button size="sm" variant="danger" onClick={() => resolve(r, "actioned", true)}>Remove content</Button>}
              <Button size="sm" variant="ghost" onClick={() => resolve(r, "dismissed")}>Dismiss</Button>
            </div>
          </div>
        ))}
        <p className="text-xs text-muted-foreground">Your role: {myRole}. Admins can manage member roles from the Members tab.</p>
      </section>
    </div>
  );
}
