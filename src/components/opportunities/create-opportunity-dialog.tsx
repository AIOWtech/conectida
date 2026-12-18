"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { FieldError, Input, Label, Select, Textarea } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";
import { useViewer } from "@/hooks/use-viewer";
import { OPPORTUNITY_KINDS } from "@/lib/constants";
import { getBrowserClient } from "@/lib/supabase/client";
import { errorMessage } from "@/lib/utils";
import { firstError, opportunitySchema } from "@/lib/validation";

export function CreateOpportunityDialog({ onClose, onCreated }: { onClose: () => void; onCreated?: () => void }) {
  const { me } = useViewer();
  const { toast } = useToast();
  const [f, setF] = useState({ title: "", description: "", kind: "job", location: "", isRemote: false, applyUrl: "", deadline: "" });
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit() {
    setError(null);
    const parsed = opportunitySchema.safeParse({ ...f, location: f.location || undefined, deadline: f.deadline || undefined });
    if (!parsed.success) return setError(firstError(parsed.error));
    if (!f.isRemote && !f.location.trim()) return setError("Add a location or mark the role as remote.");
    setBusy(true);
    const { error } = await getBrowserClient().from("opportunities").insert({
      poster_id: me.id, title: f.title.trim(), description: f.description.trim(), kind: f.kind, location: f.location.trim() || null,
      is_remote: f.isRemote, apply_url: f.applyUrl.trim(), deadline: f.deadline || null,
    });
    setBusy(false);
    if (error) return setError(errorMessage(error));
    toast("Opportunity posted");
    onCreated?.();
    onClose();
  }

  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => setF((s) => ({ ...s, [k]: e.target.value }));
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader><DialogTitle>Post an opportunity</DialogTitle></DialogHeader>
        <DialogBody className="space-y-4">
          <div><Label htmlFor="op-title">Title</Label><Input id="op-title" value={f.title} onChange={set("title")} maxLength={120} /></div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div><Label htmlFor="op-kind">Type</Label><Select id="op-kind" value={f.kind} onChange={set("kind")}>{OPPORTUNITY_KINDS.map((k) => <option key={k.value} value={k.value}>{k.label}</option>)}</Select></div>
            <div><Label htmlFor="op-deadline">Apply by (optional)</Label><Input id="op-deadline" type="date" value={f.deadline} onChange={set("deadline")} /></div>
          </div>
          <label className="flex items-center gap-2 text-sm font-medium"><input type="checkbox" checked={f.isRemote} onChange={(e) => setF((s) => ({ ...s, isRemote: e.target.checked }))} className="size-4 accent-[hsl(var(--primary))]" /> Remote</label>
          {!f.isRemote && <div><Label htmlFor="op-loc">Location</Label><Input id="op-loc" value={f.location} onChange={set("location")} maxLength={120} /></div>}
          <div><Label htmlFor="op-url">Application link</Label><Input id="op-url" type="url" placeholder="https://" value={f.applyUrl} onChange={set("applyUrl")} /></div>
          <div><Label htmlFor="op-desc">Description</Label><Textarea id="op-desc" value={f.description} onChange={set("description")} maxLength={6000} className="min-h-32" /></div>
          <FieldError message={error} />
        </DialogBody>
        <DialogFooter><Button variant="ghost" onClick={onClose}>Cancel</Button><Button onClick={submit} loading={busy}>Publish</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
