"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Calendar, ExternalLink, Flag, Globe, MapPin, Send, Star, Trash2 } from "lucide-react";
import { Avatar, VerifiedBadge } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { EmptyState, ListSkeleton } from "@/components/ui/states";
import { useToast } from "@/components/ui/toast";
import { PersonRow } from "@/components/social/person-row";
import { ReportDialog } from "@/components/social/report-dialog";
import { useViewer } from "@/hooks/use-viewer";
import { PERSON_COLUMNS } from "@/lib/data/people";
import { getBrowserClient } from "@/lib/supabase/client";
import { errorMessage, formatEventDate, timeAgo } from "@/lib/utils";
import type { EventItem, PersonLite } from "@/lib/types";

type Status = "going" | "interested" | null;
type Attendee = { status: string; person: PersonLite };
type Discussion = { id: string; body: string; created_at: string; author_id: string; author: PersonLite };

export function EventDetail({ event, myStatus }: { event: EventItem; myStatus: Status }) {
  const { me } = useViewer();
  const { toast } = useToast();
  const router = useRouter();
  const [status, setStatus] = useState<Status>(myStatus);
  const [attendees, setAttendees] = useState<Attendee[] | null>(null);
  const [posts, setPosts] = useState<Discussion[] | null>(null);
  const [text, setText] = useState("");
  const [report, setReport] = useState(false);
  const bottom = useRef<HTMLDivElement>(null);
  const isHost = event.host_id === me.id;
  const past = new Date(event.ends_at ?? event.starts_at) < new Date();
  const AUTH = `author:profiles!event_discussions_author_id_fkey(${PERSON_COLUMNS})`;

  const loadAttendees = useCallback(async () => {
    const { data } = await getBrowserClient().from("event_attendees").select(`status, person:profiles!event_attendees_user_id_fkey(${PERSON_COLUMNS})`).eq("event_id", event.id).order("created_at").limit(200);
    setAttendees((data ?? []) as unknown as Attendee[]);
  }, [event.id]);

  useEffect(() => {
    const supabase = getBrowserClient();
    loadAttendees();
    supabase.from("event_discussions").select(`id, body, created_at, author_id, ${AUTH}`).eq("event_id", event.id).order("created_at").limit(200).then(({ data }) => setPosts((data ?? []) as unknown as Discussion[]));
    const ch = supabase.channel(`event:${event.id}`).on("postgres_changes", { event: "INSERT", schema: "public", table: "event_discussions", filter: `event_id=eq.${event.id}` }, async (p) => {
      const { data } = await supabase.from("event_discussions").select(`id, body, created_at, author_id, ${AUTH}`).eq("id", (p.new as any).id).single();
      if (data) setPosts((l) => (l && !l.some((x) => x.id === (data as any).id) ? [...l, data as unknown as Discussion] : l));
    }).subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [event.id, loadAttendees, AUTH]);

  async function rsvp(next: Status) {
    const supabase = getBrowserClient();
    const prev = status;
    const target = next === prev ? null : next;
    setStatus(target);
    const { error } = !target
      ? await supabase.from("event_attendees").delete().eq("event_id", event.id).eq("user_id", me.id)
      : prev
      ? await supabase.from("event_attendees").update({ status: target }).eq("event_id", event.id).eq("user_id", me.id)
      : await supabase.from("event_attendees").insert({ event_id: event.id, user_id: me.id, status: target });
    if (error) { setStatus(prev); return toast(errorMessage(error), "error"); }
    loadAttendees();
  }

  async function send(e: React.FormEvent) {
    e.preventDefault();
    const body = text.trim();
    if (!body) return;
    setText("");
    const { error } = await getBrowserClient().from("event_discussions").insert({ event_id: event.id, author_id: me.id, body });
    if (error) { setText(body); toast(errorMessage(error), "error"); }
  }

  async function removePost(id: string) {
    const { error } = await getBrowserClient().from("event_discussions").delete().eq("id", id);
    if (error) return toast(errorMessage(error), "error");
    setPosts((l) => l?.filter((p) => p.id !== id) ?? l);
  }

  async function removeEvent() {
    if (!window.confirm("Delete this event? Attendees will lose access to it.")) return;
    const { error } = await getBrowserClient().from("events").delete().eq("id", event.id);
    if (error) return toast(errorMessage(error), "error");
    toast("Event deleted");
    router.replace("/events");
  }

  const going = attendees?.filter((a) => a.status === "going") ?? [];
  const interested = attendees?.filter((a) => a.status === "interested") ?? [];

  return (
    <div className="space-y-3">
      <section className="card overflow-hidden">
        <div className="h-36 bg-gradient-to-br from-primary/80 to-accent/50 sm:h-52">{event.cover_url && <img src={event.cover_url} alt="" className="size-full object-cover" />}</div>
        <div className="space-y-4 p-4 sm:p-6">
          <div>
            <h1 className="text-xl font-extrabold tracking-tight sm:text-2xl">{event.title}</h1>
            <ul className="mt-2 space-y-1.5 text-sm text-muted-foreground [&_svg]:size-4 [&_li]:flex [&_li]:items-center [&_li]:gap-2">
              <li><Calendar />{formatEventDate(event.starts_at)}{event.ends_at ? ` – ${new Date(event.ends_at).toLocaleString(undefined, { hour: "numeric", minute: "2-digit" })}` : ""}</li>
              <li>{event.is_online ? <><Globe />Online event</> : <><MapPin />{event.location}</>}</li>
            </ul>
            {event.host && <Link href={`/profile/${event.host.username}`} className="mt-3 flex items-center gap-2 text-sm"><Avatar src={event.host.avatar_url} name={event.host.display_name} size="sm" /><span>Hosted by <strong>{event.host.display_name}</strong></span>{event.host.is_verified && <VerifiedBadge />}</Link>}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {past ? <span className="rounded-full bg-muted px-3 py-1.5 text-sm font-semibold">This event has ended</span> : (
              <>
                <Button variant={status === "going" ? "primary" : "outline"} onClick={() => rsvp("going")} aria-pressed={status === "going"}>{status === "going" ? "Going ✓" : "Going"}</Button>
                <Button variant={status === "interested" ? "accent" : "outline"} onClick={() => rsvp("interested")} aria-pressed={status === "interested"}><Star /> Interested</Button>
              </>
            )}
            {event.online_url && status === "going" && !past && <Button asChild variant="secondary"><a href={event.online_url} target="_blank" rel="noopener noreferrer nofollow">Join online <ExternalLink /></a></Button>}
            {isHost ? <Button variant="ghost" onClick={removeEvent}><Trash2 /> Delete</Button> : <Button variant="ghost" onClick={() => setReport(true)}><Flag /> Report</Button>}
          </div>
          {event.description && <p className="whitespace-pre-wrap text-sm">{event.description}</p>}
        </div>
      </section>

      <section className="card space-y-3 p-4" aria-label="Attendees">
        <h2 className="text-sm font-bold">Attendees · {going.length} going{interested.length ? `, ${interested.length} interested` : ""}</h2>
        {!attendees ? <ListSkeleton rows={2} /> : attendees.length === 0 ? <p className="text-sm text-muted-foreground">No one has responded yet.</p> : (
          <div className="grid gap-3 sm:grid-cols-2">{attendees.slice(0, 24).map((a) => <PersonRow key={a.person.id} person={a.person} subtitle={a.status === "going" ? "Going" : "Interested"} />)}</div>
        )}
      </section>

      <section className="card p-4" aria-label="Discussion">
        <h2 className="mb-3 text-sm font-bold">Discussion</h2>
        {!posts ? <ListSkeleton rows={2} /> : posts.length === 0 ? <EmptyState title="No messages yet" description="Ask a question or say hello to other attendees." className="py-6" /> : (
          <ul className="space-y-3">
            {posts.map((p) => (
              <li key={p.id} className="flex gap-3">
                <Link href={`/profile/${p.author.username}`}><Avatar src={p.author.avatar_url} name={p.author.display_name} size="sm" /></Link>
                <div className="min-w-0 flex-1 rounded-2xl bg-muted px-3.5 py-2">
                  <p className="text-xs"><strong>{p.author.display_name}</strong> <span className="text-muted-foreground">{timeAgo(p.created_at)}</span></p>
                  <p className="whitespace-pre-wrap break-words text-sm">{p.body}</p>
                </div>
                {(p.author_id === me.id || isHost) && <Button variant="ghost" size="icon-sm" aria-label="Delete message" onClick={() => removePost(p.id)}><Trash2 /></Button>}
              </li>
            ))}
            <div ref={bottom} />
          </ul>
        )}
        <form onSubmit={send} className="mt-4 flex gap-2">
          <Input value={text} onChange={(e) => setText(e.target.value)} maxLength={1500} placeholder="Write to attendees…" aria-label="Write to attendees" />
          <Button type="submit" size="icon" aria-label="Send" disabled={!text.trim()}><Send /></Button>
        </form>
      </section>
      <ReportDialog target={report ? { type: "event", id: event.id } : null} onClose={() => setReport(false)} />
    </div>
  );
}
