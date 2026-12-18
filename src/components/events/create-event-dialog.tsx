"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { FieldError, Input, Label, Select, Textarea } from "@/components/ui/input";
import { useViewer } from "@/hooks/use-viewer";
import { uploadPublic, validateMedia } from "@/lib/data/upload";
import { getBrowserClient } from "@/lib/supabase/client";
import { errorMessage } from "@/lib/utils";
import { eventSchema, firstError } from "@/lib/validation";

export function CreateEventDialog({ onClose, onCreated, communityId }: { onClose: () => void; onCreated?: () => void; communityId?: string }) {
  const router = useRouter();
  const { me } = useViewer();
  const [f, setF] = useState({ title: "", description: "", startsAt: "", endsAt: "", isOnline: false, location: "", onlineUrl: "", communityId: communityId ?? "" });
  const [cover, setCover] = useState<File | null>(null);
  const [communities, setCommunities] = useState<{ id: string; name: string }[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    getBrowserClient().from("community_members").select("community:communities!community_members_community_id_fkey(id, name)").eq("user_id", me.id).eq("status", "active")
      .then(({ data }) => setCommunities(((data ?? []) as any[]).map((r) => r.community).filter(Boolean)));
  }, [me.id]);

  async function submit() {
    setError(null);
    const parsed = eventSchema.safeParse({ title: f.title, description: f.description, startsAt: f.startsAt, endsAt: f.endsAt || undefined, isOnline: f.isOnline, location: f.location || undefined, onlineUrl: f.onlineUrl || "" });
    if (!parsed.success) return setError(firstError(parsed.error));
    if (new Date(f.startsAt) < new Date()) return setError("Start time must be in the future.");
    if (f.endsAt && new Date(f.endsAt) < new Date(f.startsAt)) return setError("End time must be after the start.");
    if (!f.isOnline && !f.location.trim()) return setError("Add a location, or mark the event as online.");
    if (cover && (validateMedia(cover) || !cover.type.startsWith("image/"))) return setError("Cover must be an image under 10 MB.");
    setBusy(true);
    try {
      const supabase = getBrowserClient();
      const cover_url = cover ? await uploadPublic(supabase, "covers", me.id, cover) : null;
      const { data, error } = await supabase.from("events").insert({
        host_id: me.id, community_id: f.communityId || null, title: f.title.trim(), description: f.description.trim(), cover_url,
        starts_at: new Date(f.startsAt).toISOString(), ends_at: f.endsAt ? new Date(f.endsAt).toISOString() : null,
        is_online: f.isOnline, location: f.isOnline ? null : f.location.trim(), online_url: f.isOnline && f.onlineUrl ? f.onlineUrl : null,
      }).select("id").single();
      if (error) throw error;
      await supabase.from("event_attendees").insert({ event_id: data.id, user_id: me.id, status: "going" });
      onCreated?.();
      onClose();
      router.push(`/events/${data.id}`);
    } catch (e) { setError(errorMessage(e)); setBusy(false); }
  }

  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => setF((s) => ({ ...s, [k]: e.target.value }));
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader><DialogTitle>Create an event</DialogTitle></DialogHeader>
        <DialogBody className="space-y-4">
          <div><Label htmlFor="ev-title">Title</Label><Input id="ev-title" value={f.title} onChange={set("title")} maxLength={120} /></div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div><Label htmlFor="ev-start">Starts</Label><Input id="ev-start" type="datetime-local" value={f.startsAt} onChange={set("startsAt")} /></div>
            <div><Label htmlFor="ev-end">Ends (optional)</Label><Input id="ev-end" type="datetime-local" value={f.endsAt} onChange={set("endsAt")} /></div>
          </div>
          <label className="flex items-center gap-2 text-sm font-medium"><input type="checkbox" checked={f.isOnline} onChange={(e) => setF((s) => ({ ...s, isOnline: e.target.checked }))} className="size-4 accent-[hsl(var(--primary))]" /> This is an online event</label>
          {f.isOnline
            ? <div><Label htmlFor="ev-url">Meeting link</Label><Input id="ev-url" type="url" placeholder="https://" value={f.onlineUrl} onChange={set("onlineUrl")} /></div>
            : <div><Label htmlFor="ev-loc">Location</Label><Input id="ev-loc" value={f.location} onChange={set("location")} maxLength={160} /></div>}
          <div><Label htmlFor="ev-desc">Description</Label><Textarea id="ev-desc" value={f.description} onChange={set("description")} maxLength={4000} /></div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div><Label htmlFor="ev-cover">Cover image</Label><Input id="ev-cover" type="file" accept="image/*" className="py-1.5" onChange={(e) => setCover(e.target.files?.[0] ?? null)} /></div>
            {communities.length > 0 && <div><Label htmlFor="ev-comm">Community (optional)</Label><Select id="ev-comm" value={f.communityId} onChange={set("communityId")}><option value="">None</option>{communities.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</Select></div>}
          </div>
          <FieldError message={error} />
        </DialogBody>
        <DialogFooter><Button variant="ghost" onClick={onClose}>Cancel</Button><Button onClick={submit} loading={busy}>Create event</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
