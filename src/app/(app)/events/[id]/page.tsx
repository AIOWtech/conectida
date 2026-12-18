import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { EventDetail } from "@/components/events/event-detail";
import type { EventItem } from "@/lib/types";

export default async function EventPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const { data: event } = await supabase.from("events").select("*, host:profiles!events_host_id_fkey(id, username, display_name, avatar_url, is_verified, account_type)").eq("id", id).maybeSingle();
  if (!event) notFound();
  const { data: mine } = await supabase.from("event_attendees").select("status").eq("event_id", id).eq("user_id", user!.id).maybeSingle();
  return <EventDetail event={event as unknown as EventItem} myStatus={(mine?.status as "going" | "interested" | undefined) ?? null} />;
}
