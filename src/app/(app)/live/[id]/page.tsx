import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { PageHeader } from "@/components/layout/page-header";
import { LiveRoom } from "@/components/live/live-room";

export default async function LiveSessionPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) notFound();
  const { data: session } = await supabase.from("live_sessions").select("id, title, room_name, host_id, status").eq("id", id).eq("status", "live").maybeSingle();
  if (!session) notFound();
  return <div className="space-y-4"><PageHeader title={session.title} description="Live video room" /><LiveRoom roomName={session.room_name} isHost={session.host_id === user.id} /></div>;
}
