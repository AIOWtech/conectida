"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Radio, Video, Users } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { EmptyState, ErrorState, ListSkeleton } from "@/components/ui/states";
import { useViewer } from "@/hooks/use-viewer";
import { getBrowserClient } from "@/lib/supabase/client";
import { useToast } from "@/components/ui/toast";
import { errorMessage } from "@/lib/utils";

type LiveSession = { id: string; title: string; room_name: string; host_id: string; created_at: string; host?: { display_name: string; username: string } };

export default function LiveSessionsPage() {
  const { me } = useViewer();
  const { toast } = useToast();
  const [sessions, setSessions] = useState<LiveSession[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const { data, error } = await getBrowserClient().from("live_sessions")
      .select("id, title, room_name, host_id, created_at, host:profiles!live_sessions_host_id_fkey(display_name, username)")
      .eq("status", "live").order("created_at", { ascending: false }).limit(50);
    if (error) { setError(true); } else { setError(false); setSessions((data ?? []) as unknown as LiveSession[]); }
    setLoading(false);
  }, []);
  useEffect(() => { void load(); }, [load]);

  async function create() {
    if (title.trim().length < 3) return toast("Give your live session a title (at least 3 characters).", "error");
    setBusy(true);
    const roomName = crypto.randomUUID().replaceAll("-", "");
    const { data, error } = await getBrowserClient().from("live_sessions")
      .insert({ host_id: me.id, title: title.trim(), room_name: roomName, status: "live" })
      .select("id").single();
    setBusy(false);
    if (error) return toast(errorMessage(error), "error");
    setCreateOpen(false);
    window.location.href = `/live/${data.id}`;
  }

  async function endSession(id: string) {
    const { error } = await getBrowserClient().from("live_sessions").update({ status: "ended", ended_at: new Date().toISOString() }).eq("id", id).eq("host_id", me.id);
    if (error) return toast(errorMessage(error), "error");
    toast("Live session ended.");
    load();
  }

  return (
    <div className="space-y-5">
      <PageHeader title="Live Sessions" description="Host a video conversation with your accepted connections. Live rooms are visible only to connected people." />
      <section className="card flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3"><span className="rounded-xl bg-primary/10 p-3 text-primary"><Radio /></span><div><h2 className="font-semibold">Start a live session</h2><p className="text-sm text-muted-foreground">Create a room, invite participants and meet face to face.</p></div></div>
        <Button onClick={() => setCreateOpen(true)}><Video /> Go live</Button>
      </section>
      {error ? <div className="card"><ErrorState onRetry={load} /></div> : loading ? <div className="card p-4"><ListSkeleton rows={4} /></div> : sessions.length === 0 ? (
        <div className="card"><EmptyState icon={<Users />} title="No live sessions right now" description="Start one and invite people to join." /></div>
      ) : (
        <div className="space-y-3">{sessions.map((s) => (
          <article key={s.id} className="card flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
            <div className="min-w-0 flex-1"><div className="flex items-center gap-2"><span className="size-2 rounded-full bg-danger" /><h3 className="truncate font-semibold">{s.title}</h3></div><p className="mt-1 text-sm text-muted-foreground">Hosted by {s.host?.display_name ?? "Conectida member"} · {new Date(s.created_at).toLocaleString()}</p></div>
            <div className="flex gap-2"><Button asChild><Link href={`/live/${s.id}`}>Join session</Link></Button>{s.host_id === me.id && <Button variant="outline" onClick={() => endSession(s.id)}>End</Button>}</div>
          </article>
        ))}</div>
      )}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent><DialogHeader><DialogTitle>Start a live session</DialogTitle></DialogHeader><DialogBody><Label htmlFor="live-title">Session title</Label><Input id="live-title" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={120} placeholder="What would you like to discuss?" /></DialogBody><DialogFooter><Button variant="ghost" onClick={() => setCreateOpen(false)}>Cancel</Button><Button onClick={create} loading={busy}>Create room</Button></DialogFooter></DialogContent>
      </Dialog>
    </div>
  );
}
