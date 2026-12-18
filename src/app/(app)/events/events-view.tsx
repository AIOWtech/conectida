"use client";

import { useCallback, useEffect, useState } from "react";
import { Calendar, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState, ErrorState, ListSkeleton } from "@/components/ui/states";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { EventCard } from "@/components/events/event-card";
import { CreateEventDialog } from "@/components/events/create-event-dialog";
import { useViewer } from "@/hooks/use-viewer";
import { getBrowserClient } from "@/lib/supabase/client";
import type { EventItem } from "@/lib/types";

const HOST = "host:profiles!events_host_id_fkey(id, username, display_name, avatar_url, is_verified, account_type)";

export function EventsView() {
  const { me } = useViewer();
  const [upcoming, setUpcoming] = useState<EventItem[] | null>(null);
  const [going, setGoing] = useState<EventItem[]>([]);
  const [hosting, setHosting] = useState<EventItem[]>([]);
  const [past, setPast] = useState<EventItem[]>([]);
  const [goingIds, setGoingIds] = useState<Set<string>>(new Set());
  const [error, setError] = useState(false);
  const [creating, setCreating] = useState(false);

  const load = useCallback(async () => {
    const supabase = getBrowserClient();
    const now = new Date().toISOString();
    const [up, mine, host, old] = await Promise.all([
      supabase.from("events").select(`*, ${HOST}`).gte("starts_at", now).order("starts_at").limit(40),
      supabase.from("event_attendees").select(`status, event:events!event_attendees_event_id_fkey(*, ${HOST})`).eq("user_id", me.id).limit(60),
      supabase.from("events").select(`*, ${HOST}`).eq("host_id", me.id).order("starts_at", { ascending: false }).limit(40),
      supabase.from("events").select(`*, ${HOST}`).lt("starts_at", now).order("starts_at", { ascending: false }).limit(20),
    ]);
    if (up.error || mine.error || host.error || old.error) return setError(true);
    setError(false);
    const mineRows = ((mine.data ?? []) as any[]).filter((r) => r.event && r.status === "going");
    setUpcoming((up.data ?? []) as unknown as EventItem[]);
    setGoing(mineRows.map((r) => r.event).filter((e) => new Date(e.starts_at) >= new Date()).sort((a, b) => +new Date(a.starts_at) - +new Date(b.starts_at)));
    setGoingIds(new Set(mineRows.map((r) => r.event.id)));
    setHosting((host.data ?? []) as unknown as EventItem[]);
    setPast((old.data ?? []) as unknown as EventItem[]);
  }, [me.id]);
  useEffect(() => { load(); }, [load]);

  const list = (items: EventItem[], empty: string) =>
    items.length === 0 ? <div className="card"><EmptyState icon={<Calendar />} title={empty} /></div> : <div className="space-y-3">{items.map((e) => <EventCard key={e.id} event={e} going={goingIds.has(e.id)} />)}</div>;

  return (
    <div className="space-y-3">
      <div className="flex justify-end"><Button onClick={() => setCreating(true)}><Plus /> Create event</Button></div>
      {error ? <div className="card"><ErrorState onRetry={load} /></div> : !upcoming ? <div className="card p-4"><ListSkeleton /></div> : (
        <Tabs defaultValue="upcoming">
          <TabsList className="card rounded-b-none border-b-0 px-1">
            <TabsTrigger value="upcoming">Upcoming</TabsTrigger><TabsTrigger value="going">Going</TabsTrigger><TabsTrigger value="hosting">Hosting</TabsTrigger><TabsTrigger value="past">Past</TabsTrigger>
          </TabsList>
          <div className="mt-3">
            <TabsContent value="upcoming">{upcoming.length === 0 ? <div className="card"><EmptyState icon={<Calendar />} title="No upcoming events" description="Host the first one and invite people." action={<Button onClick={() => setCreating(true)}>Create an event</Button>} /></div> : list(upcoming, "")}</TabsContent>
            <TabsContent value="going">{list(going, "You have not RSVP'd to any upcoming events")}</TabsContent>
            <TabsContent value="hosting">{list(hosting, "You are not hosting any events")}</TabsContent>
            <TabsContent value="past">{list(past, "No past events")}</TabsContent>
          </div>
        </Tabs>
      )}
      {creating && <CreateEventDialog onClose={() => setCreating(false)} onCreated={load} />}
    </div>
  );
}
