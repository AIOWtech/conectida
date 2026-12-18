"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Camera } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { FieldError, Input, Label, Select, Textarea } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";
import { CREATOR_CATEGORIES, INTERESTS, ORG_INDUSTRIES, ORG_SIZES } from "@/lib/constants";
import { uploadPublic, validateMedia } from "@/lib/data/upload";
import { getBrowserClient } from "@/lib/supabase/client";
import { cn, errorMessage } from "@/lib/utils";
import { urlSchema } from "@/lib/validation";
import type { Profile } from "@/lib/types";

export interface OrgDetails { legal_name: string | null; industry: string | null; size: string | null; founded_year: number | null; headquarters: string | null }

export function EditProfileDialog({ profile, organisation, onClose }: { profile: Profile; organisation: OrgDetails | null; onClose: () => void }) {
  const router = useRouter();
  const { toast } = useToast();
  const avatarRef = useRef<HTMLInputElement>(null);
  const coverRef = useRef<HTMLInputElement>(null);
  const [f, setF] = useState({
    display_name: profile.display_name, bio: profile.bio, profession: profile.profession ?? "", location: profile.location ?? "", website: profile.website ?? "",
    category: profile.category ?? "", interests: profile.interests, avatar_url: profile.avatar_url, cover_url: profile.cover_url,
  });
  const [org, setOrg] = useState({ legal_name: organisation?.legal_name ?? "", industry: organisation?.industry ?? "", size: organisation?.size ?? "", founded_year: organisation?.founded_year ? String(organisation.founded_year) : "", headquarters: organisation?.headquarters ?? "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const isOrg = profile.account_type === "organisation";

  async function pick(file: File | undefined, field: "avatar_url" | "cover_url") {
    if (!file) return;
    if (!file.type.startsWith("image/")) return toast("Please choose an image.", "error");
    const problem = validateMedia(file);
    if (problem) return toast(problem, "error");
    try {
      const url = await uploadPublic(getBrowserClient(), field === "avatar_url" ? "avatars" : "covers", profile.id, file);
      setF((s) => ({ ...s, [field]: url }));
    } catch (e) { toast(errorMessage(e), "error"); }
  }

  async function save() {
    setError(null);
    if (f.display_name.trim().length < 2) return setError("Enter your name.");
    if (f.website.trim() && !urlSchema.safeParse(f.website).success) return setError("Enter the website as a full URL, including https://");
    if (isOrg && org.founded_year && !/^\d{4}$/.test(org.founded_year)) return setError("Founded year must be a 4-digit year.");
    setBusy(true);
    const supabase = getBrowserClient();
    const { error: e1 } = await supabase.from("profiles").update({
      display_name: f.display_name.trim(), bio: f.bio.trim(), profession: f.profession.trim() || null, location: f.location.trim() || null,
      website: f.website.trim() || null, category: f.category || null, interests: f.interests, avatar_url: f.avatar_url, cover_url: f.cover_url,
    }).eq("id", profile.id);
    let e2 = null;
    if (!e1 && isOrg) {
      ({ error: e2 } = await supabase.from("organisations").upsert({
        profile_id: profile.id, legal_name: org.legal_name.trim() || null, industry: org.industry || null, size: org.size || null,
        founded_year: org.founded_year ? Number(org.founded_year) : null, headquarters: org.headquarters.trim() || null,
      }, { onConflict: "profile_id" }));
    }
    setBusy(false);
    if (e1 || e2) return setError(errorMessage(e1 ?? e2));
    toast("Profile updated");
    onClose();
    router.refresh();
  }

  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => setF((s) => ({ ...s, [k]: e.target.value }));

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader><DialogTitle>Edit profile</DialogTitle></DialogHeader>
        <DialogBody className="space-y-4">
          <div className="relative">
            <button type="button" onClick={() => coverRef.current?.click()} className="group relative block h-28 w-full overflow-hidden rounded-xl bg-gradient-to-br from-primary/80 to-primary/40" aria-label="Change cover image">
              {f.cover_url && <img src={f.cover_url} alt="" className="size-full object-cover" />}
              <span className="absolute inset-0 flex items-center justify-center bg-black/30 text-white opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100"><Camera className="size-5" /></span>
            </button>
            <button type="button" onClick={() => avatarRef.current?.click()} className="group absolute -bottom-8 left-4 rounded-full" aria-label="Change profile photo">
              <Avatar src={f.avatar_url} name={f.display_name || "?"} size="xl" className="ring-4 ring-surface" />
              <span className="absolute inset-0 flex items-center justify-center rounded-full bg-black/30 text-white opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100"><Camera className="size-5" /></span>
            </button>
            <input ref={coverRef} type="file" accept="image/*" hidden onChange={(e) => pick(e.target.files?.[0], "cover_url")} />
            <input ref={avatarRef} type="file" accept="image/*" hidden onChange={(e) => pick(e.target.files?.[0], "avatar_url")} />
          </div>
          <div className="pt-8"><Label htmlFor="ep-name">{isOrg ? "Organisation name" : "Name"}</Label><Input id="ep-name" value={f.display_name} onChange={set("display_name")} maxLength={60} /></div>
          <div><Label htmlFor="ep-bio">Bio</Label><Textarea id="ep-bio" value={f.bio} onChange={set("bio")} maxLength={500} /><p className="mt-1 text-right text-xs text-muted-foreground">{f.bio.length}/500</p></div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div><Label htmlFor="ep-prof">{isOrg ? "Tagline" : "Profession"}</Label><Input id="ep-prof" value={f.profession} onChange={set("profession")} maxLength={80} /></div>
            <div><Label htmlFor="ep-loc">Location</Label><Input id="ep-loc" value={f.location} onChange={set("location")} maxLength={80} /></div>
          </div>
          <div><Label htmlFor="ep-web">Website</Label><Input id="ep-web" type="url" placeholder="https://" value={f.website} onChange={set("website")} /></div>
          {profile.account_type === "creator" && (
            <div><Label htmlFor="ep-cat">Creator type</Label><Select id="ep-cat" value={f.category} onChange={set("category")}><option value="">Select…</option>{CREATOR_CATEGORIES.map((c) => <option key={c}>{c}</option>)}</Select></div>
          )}
          {isOrg && (
            <div className="grid gap-4 sm:grid-cols-2">
              <div><Label htmlFor="eo-ind">Industry</Label><Select id="eo-ind" value={org.industry} onChange={(e) => setOrg({ ...org, industry: e.target.value })}><option value="">Select…</option>{ORG_INDUSTRIES.map((c) => <option key={c}>{c}</option>)}</Select></div>
              <div><Label htmlFor="eo-size">Size</Label><Select id="eo-size" value={org.size} onChange={(e) => setOrg({ ...org, size: e.target.value })}><option value="">Select…</option>{ORG_SIZES.map((c) => <option key={c}>{c}</option>)}</Select></div>
              <div><Label htmlFor="eo-legal">Legal name</Label><Input id="eo-legal" value={org.legal_name} onChange={(e) => setOrg({ ...org, legal_name: e.target.value })} /></div>
              <div><Label htmlFor="eo-year">Founded</Label><Input id="eo-year" inputMode="numeric" value={org.founded_year} onChange={(e) => setOrg({ ...org, founded_year: e.target.value })} maxLength={4} /></div>
              <div className="sm:col-span-2"><Label htmlFor="eo-hq">Headquarters</Label><Input id="eo-hq" value={org.headquarters} onChange={(e) => setOrg({ ...org, headquarters: e.target.value })} /></div>
            </div>
          )}
          <fieldset>
            <legend className="mb-1.5 text-sm font-medium">Interests</legend>
            <div className="flex flex-wrap gap-1.5">
              {INTERESTS.map((i) => {
                const on = f.interests.includes(i);
                return <button key={i} type="button" aria-pressed={on} onClick={() => setF((s) => ({ ...s, interests: on ? s.interests.filter((x) => x !== i) : [...s.interests, i].slice(0, 12) }))} className={cn("rounded-full border px-3 py-1 text-xs font-semibold", on ? "border-primary bg-primary/10 text-primary" : "border-border hover:bg-muted")}>{i}</button>;
              })}
            </div>
          </fieldset>
          <FieldError message={error} />
        </DialogBody>
        <DialogFooter>
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button onClick={save} loading={busy}>Save changes</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
