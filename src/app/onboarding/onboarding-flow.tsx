"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Briefcase, Building2, Camera, Check, Sparkles, User } from "lucide-react";
import { Logo } from "@/components/logo";
import { Button } from "@/components/ui/button";
import { Avatar } from "@/components/ui/avatar";
import { FieldError, Input, Label, Select, Textarea } from "@/components/ui/input";
import { ACCOUNT_TYPES, CREATOR_CATEGORIES, INTERESTS, MAX_IMAGE_MB, ORG_INDUSTRIES, ORG_SIZES } from "@/lib/constants";
import { getBrowserClient } from "@/lib/supabase/client";
import { cn, errorMessage, fileExt } from "@/lib/utils";
import { usernameSchema } from "@/lib/validation";
import type { AccountType, Profile } from "@/lib/types";

const TYPE_ICONS = { personal: User, creator: Sparkles, organisation: Building2 } as const;

export function OnboardingFlow({ profile }: { profile: Profile }) {
  const router = useRouter();
  const supabase = getBrowserClient();
  const fileRef = useRef<HTMLInputElement>(null);
  const [step, setStep] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const [accountType, setAccountType] = useState<AccountType>("personal");
  const [displayName, setDisplayName] = useState(profile.display_name);
  const [username, setUsername] = useState("");
  const [category, setCategory] = useState("");
  const [profession, setProfession] = useState("");
  const [orgSize, setOrgSize] = useState("");
  const [interests, setInterests] = useState<string[]>([]);
  const [bio, setBio] = useState("");
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);

  const steps = ["Account type", "Your identity", "Interests", "Profile photo"];
  const isOrg = accountType === "organisation";

  async function nextFromIdentity() {
    setError(null);
    const parsed = usernameSchema.safeParse(username);
    if (!parsed.success) return setError(parsed.error.issues[0].message);
    if (displayName.trim().length < 2) return setError("Enter a name of at least 2 characters.");
    setBusy(true);
    const { data } = await supabase.from("profiles").select("id").ilike("username", parsed.data).neq("id", profile.id).maybeSingle();
    setBusy(false);
    if (data) return setError("That username is taken. Try another.");
    setUsername(parsed.data);
    setStep(2);
  }

  function pickFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) return setError("Choose an image file.");
    if (file.size > MAX_IMAGE_MB * 1024 * 1024) return setError(`Images must be under ${MAX_IMAGE_MB} MB.`);
    setError(null);
    setAvatarFile(file);
    setAvatarPreview(URL.createObjectURL(file));
  }

  async function finish() {
    setError(null);
    setBusy(true);
    try {
      let avatar_url: string | null = null;
      if (avatarFile) {
        const path = `${profile.id}/${crypto.randomUUID()}.${fileExt(avatarFile.name)}`;
        const { error: upErr } = await supabase.storage.from("avatars").upload(path, avatarFile, { contentType: avatarFile.type });
        if (upErr) throw upErr;
        avatar_url = supabase.storage.from("avatars").getPublicUrl(path).data.publicUrl;
      }
      const { error: updErr } = await supabase
        .from("profiles")
        .update({
          username,
          display_name: displayName.trim(),
          account_type: accountType,
          category: category || null,
          profession: isOrg ? null : profession.trim() || null,
          interests,
          bio: bio.trim(),
          avatar_url,
          onboarded: true,
        })
        .eq("id", profile.id);
      if (updErr) throw updErr.code === "23505" ? new Error("That username was just taken. Go back and choose another.") : updErr;
      if (isOrg) {
        const { error: orgErr } = await supabase.from("organisations").upsert({ profile_id: profile.id, industry: category || null, size: orgSize || null }, { onConflict: "profile_id" });
        if (orgErr) throw orgErr;
      }
      router.replace("/");
      router.refresh();
    } catch (e) {
      setError(errorMessage(e));
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto flex min-h-dvh max-w-xl flex-col px-5 py-8 safe-top">
      <Logo />
      <div className="mt-8 flex gap-1.5" role="progressbar" aria-valuemin={1} aria-valuemax={steps.length} aria-valuenow={step + 1} aria-label="Onboarding progress">
        {steps.map((s, i) => (
          <div key={s} className={cn("h-1.5 flex-1 rounded-full transition-colors", i <= step ? "bg-primary" : "bg-muted")} />
        ))}
      </div>
      <p className="mt-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Step {step + 1} of {steps.length}</p>

      <div className="mt-2 flex-1">
        {step === 0 && (
          <section>
            <h1 className="text-2xl font-extrabold tracking-tight">How will you use Conectida?</h1>
            <p className="mt-1.5 text-sm text-muted-foreground">You can change your profile details later.</p>
            <div className="mt-6 space-y-3" role="radiogroup" aria-label="Account type">
              {ACCOUNT_TYPES.map((t) => {
                const Icon = TYPE_ICONS[t.value];
                const active = accountType === t.value;
                return (
                  <button
                    key={t.value}
                    role="radio"
                    aria-checked={active}
                    onClick={() => setAccountType(t.value)}
                    className={cn("flex w-full items-center gap-4 rounded-2xl border p-4 text-left transition-colors", active ? "border-primary bg-primary/5" : "border-border bg-surface hover:bg-muted")}
                  >
                    <span className={cn("flex size-11 items-center justify-center rounded-xl", active ? "bg-primary text-primary-foreground" : "bg-muted")}><Icon className="size-5" /></span>
                    <span className="flex-1">
                      <span className="block font-semibold">{t.label}</span>
                      <span className="block text-sm text-muted-foreground">{t.description}</span>
                    </span>
                    {active && <Check className="size-5 text-primary" />}
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {step === 1 && (
          <section className="space-y-4">
            <div>
              <h1 className="text-2xl font-extrabold tracking-tight">{isOrg ? "Tell us about your organisation" : "Set up your identity"}</h1>
              <p className="mt-1.5 text-sm text-muted-foreground">This is how people will find and recognise you.</p>
            </div>
            <div>
              <Label htmlFor="dn">{isOrg ? "Organisation name" : "Display name"}</Label>
              <Input id="dn" value={displayName} onChange={(e) => setDisplayName(e.target.value)} maxLength={60} />
            </div>
            <div>
              <Label htmlFor="un">Username</Label>
              <div className="relative">
                <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">@</span>
                <Input id="un" className="pl-7" value={username} onChange={(e) => setUsername(e.target.value.toLowerCase())} maxLength={20} autoCapitalize="none" autoCorrect="off" />
              </div>
              <p className="mt-1.5 text-xs text-muted-foreground">3–20 characters: lowercase letters, numbers and underscores.</p>
            </div>
            {accountType === "creator" && (
              <div>
                <Label htmlFor="cat">What do you create?</Label>
                <Select id="cat" value={category} onChange={(e) => setCategory(e.target.value)}>
                  <option value="">Choose a category</option>
                  {CREATOR_CATEGORIES.map((c) => <option key={c}>{c}</option>)}
                </Select>
              </div>
            )}
            {isOrg && (
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <Label htmlFor="ind">Industry</Label>
                  <Select id="ind" value={category} onChange={(e) => setCategory(e.target.value)}>
                    <option value="">Choose an industry</option>
                    {ORG_INDUSTRIES.map((c) => <option key={c}>{c}</option>)}
                  </Select>
                </div>
                <div>
                  <Label htmlFor="size">Size</Label>
                  <Select id="size" value={orgSize} onChange={(e) => setOrgSize(e.target.value)}>
                    <option value="">Choose a size</option>
                    {ORG_SIZES.map((c) => <option key={c}>{c}</option>)}
                  </Select>
                </div>
              </div>
            )}
            {!isOrg && (
              <div>
                <Label htmlFor="prof">Profession or field <span className="font-normal text-muted-foreground">(optional)</span></Label>
                <div className="relative">
                  <Briefcase className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                  <Input id="prof" className="pl-10" value={profession} onChange={(e) => setProfession(e.target.value)} maxLength={80} placeholder="e.g. Product designer" />
                </div>
              </div>
            )}
          </section>
        )}

        {step === 2 && (
          <section>
            <h1 className="text-2xl font-extrabold tracking-tight">Pick your interests</h1>
            <p className="mt-1.5 text-sm text-muted-foreground">Choose at least 3 to tune your feed and suggestions.</p>
            <div className="mt-6 flex flex-wrap gap-2">
              {INTERESTS.map((i) => {
                const on = interests.includes(i);
                return (
                  <button
                    key={i}
                    aria-pressed={on}
                    onClick={() => setInterests((s) => (on ? s.filter((x) => x !== i) : [...s, i]))}
                    className={cn("rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors", on ? "border-primary bg-primary text-primary-foreground" : "border-border bg-surface hover:bg-muted")}
                  >
                    {i}
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {step === 3 && (
          <section>
            <h1 className="text-2xl font-extrabold tracking-tight">Add a photo and a short bio</h1>
            <p className="mt-1.5 text-sm text-muted-foreground">Both are optional and can be edited anytime.</p>
            <div className="mt-6 flex flex-col items-center gap-3">
              <button onClick={() => fileRef.current?.click()} className="group relative rounded-full" aria-label="Upload profile photo">
                <Avatar size="2xl" src={avatarPreview} name={displayName || "You"} />
                <span className="absolute inset-0 flex items-center justify-center rounded-full bg-black/40 text-white opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
                  <Camera className="size-6" />
                </span>
              </button>
              <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={pickFile} />
              <Button variant="outline" size="sm" onClick={() => fileRef.current?.click()}>{avatarFile ? "Change photo" : "Upload photo"}</Button>
            </div>
            <div className="mt-6">
              <Label htmlFor="bio">Bio</Label>
              <Textarea id="bio" value={bio} onChange={(e) => setBio(e.target.value)} maxLength={500} placeholder={isOrg ? "What does your organisation do?" : "Tell people about yourself"} />
              <p className="mt-1 text-right text-xs text-muted-foreground">{bio.length}/500</p>
            </div>
          </section>
        )}
        <FieldError message={error} />
      </div>

      <div className="mt-8 flex items-center justify-between gap-3 safe-bottom">
        <Button variant="ghost" disabled={step === 0 || busy} onClick={() => { setError(null); setStep((s) => s - 1); }}>Back</Button>
        {step === 0 && <Button onClick={() => setStep(1)}>Continue</Button>}
        {step === 1 && <Button onClick={nextFromIdentity} loading={busy}>Continue</Button>}
        {step === 2 && <Button disabled={interests.length < 3} onClick={() => setStep(3)}>Continue</Button>}
        {step === 3 && <Button onClick={finish} loading={busy}>Finish and enter Conectida</Button>}
      </div>
    </div>
  );
}
