"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { FieldError, Input, Label, Select, Textarea } from "@/components/ui/input";
import { COMMUNITY_CATEGORIES } from "@/lib/constants";
import { uploadPublic, validateMedia } from "@/lib/data/upload";
import { useViewer } from "@/hooks/use-viewer";
import { getBrowserClient } from "@/lib/supabase/client";
import { errorMessage, slugify } from "@/lib/utils";
import { communitySchema, firstError } from "@/lib/validation";

export function CreateCommunityDialog({ onClose }: { onClose: () => void }) {
  const router = useRouter();
  const { me } = useViewer();
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [touched, setTouched] = useState(false);
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("");
  const [isPrivate, setIsPrivate] = useState(false);
  const [rules, setRules] = useState("");
  const [cover, setCover] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit() {
    setError(null);
    const parsed = communitySchema.safeParse({ name, slug, description, category: category || undefined, isPrivate });
    if (!parsed.success) return setError(firstError(parsed.error));
    if (cover) { const p = validateMedia(cover); if (p || !cover.type.startsWith("image/")) return setError(p ?? "Cover must be an image."); }
    setBusy(true);
    const supabase = getBrowserClient();
    try {
      const cover_url = cover ? await uploadPublic(supabase, "covers", me.id, cover) : null;
      const ruleList = rules.split("\n").map((r) => r.trim()).filter(Boolean).slice(0, 15);
      const { error } = await supabase.from("communities").insert({ name: name.trim(), slug, description: description.trim(), category: category || null, is_private: isPrivate, rules: ruleList, cover_url, created_by: me.id });
      if (error) throw error.code === "23505" ? new Error("That web address is taken. Choose another.") : error;
      router.push(`/communities/${slug}`);
      router.refresh();
    } catch (e) {
      setError(errorMessage(e));
      setBusy(false);
    }
  }

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader><DialogTitle>Create a community</DialogTitle></DialogHeader>
        <DialogBody className="space-y-4">
          <div><Label htmlFor="cc-name">Name</Label><Input id="cc-name" value={name} maxLength={60} onChange={(e) => { setName(e.target.value); if (!touched) setSlug(slugify(e.target.value)); }} /></div>
          <div><Label htmlFor="cc-slug">Web address</Label><div className="flex items-center gap-1 text-sm text-muted-foreground">/communities/<Input id="cc-slug" value={slug} onChange={(e) => { setTouched(true); setSlug(e.target.value.toLowerCase()); }} maxLength={40} className="flex-1" /></div></div>
          <div><Label htmlFor="cc-desc">Description</Label><Textarea id="cc-desc" value={description} maxLength={1000} onChange={(e) => setDescription(e.target.value)} /></div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div><Label htmlFor="cc-cat">Category</Label><Select id="cc-cat" value={category} onChange={(e) => setCategory(e.target.value)}><option value="">Select…</option>{COMMUNITY_CATEGORIES.map((c) => <option key={c}>{c}</option>)}</Select></div>
            <div><Label htmlFor="cc-cover">Cover image</Label><Input id="cc-cover" type="file" accept="image/*" onChange={(e) => setCover(e.target.files?.[0] ?? null)} className="py-1.5" /></div>
          </div>
          <div><Label htmlFor="cc-rules">Community rules (one per line)</Label><Textarea id="cc-rules" value={rules} onChange={(e) => setRules(e.target.value)} placeholder={"Be respectful\nNo spam"} /></div>
          <label className="flex items-start gap-3 rounded-xl border border-border p-3 text-sm">
            <input type="checkbox" checked={isPrivate} onChange={(e) => setIsPrivate(e.target.checked)} className="mt-0.5 size-4 accent-[hsl(var(--primary))]" />
            <span><strong className="block">Private community</strong><span className="text-muted-foreground">Only approved members can see posts. People must request to join.</span></span>
          </label>
          <FieldError message={error} />
        </DialogBody>
        <DialogFooter><Button variant="ghost" onClick={onClose}>Cancel</Button><Button onClick={submit} loading={busy}>Create community</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
