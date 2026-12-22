"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import { Bell, Ban, Lock, Monitor, Moon, Palette, ShieldAlert, Sun, User, UserCog } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { FieldError, Input, Label, Select } from "@/components/ui/input";
import { EmptyState, ListSkeleton } from "@/components/ui/states";
import { useToast } from "@/components/ui/toast";
import { useViewer, type Preferences } from "@/hooks/use-viewer";
import { getBrowserClient } from "@/lib/supabase/client";
import { cn, errorMessage } from "@/lib/utils";
import { passwordSchema, usernameSchema, emailSchema } from "@/lib/validation";
import type { PersonLite } from "@/lib/types";

const TABS = [
  { id: "account", label: "Account", icon: UserCog },
  { id: "profile", label: "Profile", icon: User },
  { id: "privacy", label: "Privacy", icon: Lock },
  { id: "security", label: "Security", icon: ShieldAlert },
  { id: "notifications", label: "Notifications", icon: Bell },
  { id: "appearance", label: "Appearance", icon: Palette },
  { id: "blocked", label: "Blocked accounts", icon: Ban },
  { id: "danger", label: "Deactivate or delete", icon: ShieldAlert },
] as const;

function Card({ title, description, children }: { title: string; description?: string; children: React.ReactNode }) {
  return (
    <section className="card space-y-4 p-4 sm:p-5">
      <div><h2 className="text-base font-bold">{title}</h2>{description && <p className="text-sm text-muted-foreground">{description}</p>}</div>
      {children}
    </section>
  );
}

function Toggle({ label, description, checked, onChange }: { label: string; description?: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-4 py-1.5">
      <span><span className="block text-sm font-semibold">{label}</span>{description && <span className="block text-sm text-muted-foreground">{description}</span>}</span>
      <button type="button" role="switch" aria-checked={checked} onClick={() => onChange(!checked)} className={cn("relative h-6 w-11 shrink-0 rounded-full transition-colors", checked ? "bg-primary" : "bg-border")}>
        <span className={cn("absolute left-0.5 top-0.5 size-5 rounded-full bg-white shadow transition-transform", checked && "translate-x-5")} />
      </button>
    </label>
  );
}

function usePrefs() {
  const { me, prefs } = useViewer();
  const { toast } = useToast();
  const [local, setLocal] = useState<Preferences | null>(prefs);
  async function set<K extends keyof Preferences>(key: K, value: Preferences[K]) {
    const prev = local;
    setLocal((p) => (p ? { ...p, [key]: value } : p));
    const { error } = await getBrowserClient().from("user_preferences").update({ [key]: value, updated_at: new Date().toISOString() }).eq("user_id", me.id);
    if (error) { setLocal(prev); toast(errorMessage(error), "error"); } else toast("Saved");
  }
  return { prefs: local, set };
}

function AccountTab() {
  const { me } = useViewer();
  const { toast } = useToast();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [username, setUsername] = useState(me.username);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<"email" | "username" | null>(null);

  useEffect(() => { getBrowserClient().auth.getUser().then(({ data }) => setEmail(data.user?.email ?? "")); }, []);

  async function changeEmail() {
    setError(null);
    const p = emailSchema.safeParse(newEmail);
    if (!p.success) return setError(p.error.issues[0].message);
    setBusy("email");
    const { error } = await getBrowserClient().auth.updateUser({ email: p.data });
    setBusy(null);
    if (error) return setError(errorMessage(error));
    setNewEmail("");
    toast("Check both inboxes to confirm the new address.");
  }
  async function changeUsername() {
    setError(null);
    const p = usernameSchema.safeParse(username);
    if (!p.success) return setError(p.error.issues[0].message);
    if (p.data === me.username) return;
    setBusy("username");
    const { error } = await getBrowserClient().from("profiles").update({ username: p.data }).eq("id", me.id);
    setBusy(null);
    if (error) return setError(error.code === "23505" ? "That username is taken." : errorMessage(error));
    toast("Username updated");
    router.refresh();
  }

  return (
    <div className="space-y-4">
      <Card title="Email" description={email ? `Signed in as ${email}` : undefined}>
        <div className="flex gap-2"><Input type="email" aria-label="New email address" placeholder="New email address" value={newEmail} onChange={(e) => setNewEmail(e.target.value)} /><Button onClick={changeEmail} loading={busy === "email"} disabled={!newEmail}>Update</Button></div>
      </Card>
      <Card title="Username" description="Your profile link is conectida.com/profile/username.">
        <div className="flex gap-2"><Input aria-label="Username" value={username} onChange={(e) => setUsername(e.target.value.toLowerCase())} maxLength={20} /><Button onClick={changeUsername} loading={busy === "username"} disabled={username === me.username}>Save</Button></div>
        <FieldError message={error} />
      </Card>
      <Card title="Account type" description="Set when you joined. It controls profile fields and what you can post.">
        <p className="text-sm font-semibold capitalize">{me.account_type}</p>
      </Card>
    </div>
  );
}

function PrivacyTab() {
  const { prefs, set } = usePrefs();
  if (!prefs) return <ListSkeleton rows={3} />;
  return (
    <Card title="Privacy" description="Control who can reach you and what others can see.">
      <div><Label htmlFor="msg-from">Who can message you</Label>
        <Select id="msg-from" value={prefs.allow_messages_from} onChange={(e) => set("allow_messages_from", e.target.value as Preferences["allow_messages_from"])}>
          <option value="everyone">Everyone</option><option value="connections">Connections only</option><option value="nobody">Nobody</option>
        </Select></div>
      <Toggle label="Allow connection requests" description="Others can send you connection requests." checked={prefs.allow_connection_requests} onChange={(v) => set("allow_connection_requests", v)} />
      <Toggle label="Show when I am online" description="Turn off to appear offline. Takes effect on your next visit." checked={prefs.show_online_status} onChange={(v) => set("show_online_status", v)} />
    </Card>
  );
}

function PushDeviceCard() {
  const { toast } = useToast();
  const [supported, setSupported] = useState(false);
  const [enabled, setEnabled] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const available = typeof window !== "undefined" && "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
    setSupported(available);
    if (!available) return;
    navigator.serviceWorker.register("/sw.js").then((registration) => registration.pushManager.getSubscription()).then((subscription) => setEnabled(Boolean(subscription))).catch(() => setEnabled(false));
  }, []);

  function decodeKey(value: string) {
    const padding = "=".repeat((4 - value.length % 4) % 4);
    const base64 = (value + padding).replace(/-/g, "+").replace(/_/g, "/");
    const raw = window.atob(base64);
    return Uint8Array.from(raw, (char) => char.charCodeAt(0));
  }

  async function enable() {
    setBusy(true);
    try {
      const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
      if (!publicKey) throw new Error("Push notifications are not configured yet.");
      const permission = await Notification.requestPermission();
      if (permission !== "granted") throw new Error("Notification permission was not granted on this device.");
      const registration = await navigator.serviceWorker.register("/sw.js");
      const subscription = await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: decodeKey(publicKey) as BufferSource });
      const response = await fetch("/api/push/subscribe", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ subscription: subscription.toJSON() }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not enable push notifications.");
      setEnabled(true); toast("Push notifications enabled on this device.");
    } catch (err) {
      toast(err instanceof Error ? err.message : "Could not enable push notifications.", "error");
    } finally { setBusy(false); }
  }

  async function disable() {
    setBusy(true);
    try {
      const registration = await navigator.serviceWorker.getRegistration("/");
      const subscription = await registration?.pushManager.getSubscription();
      if (subscription) {
        const response = await fetch("/api/push/subscribe", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ endpoint: subscription.endpoint }) });
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || "Could not remove this device.");
        await subscription.unsubscribe();
      }
      setEnabled(false); toast("Push notifications disabled on this device.");
    } catch (err) {
      toast(err instanceof Error ? err.message : "Could not disable push notifications.", "error");
    } finally { setBusy(false); }
  }

  return (
    <Card title="Device push notifications" description="Get Conectida alerts on this device, even when the app is closed.">
      {!supported ? <p className="text-sm text-muted-foreground">This browser does not support web push notifications. Try installing Conectida or using a supported browser.</p> : (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="text-sm"><p className="font-semibold">{enabled ? "Enabled on this device" : "Not enabled on this device"}</p><p className="text-muted-foreground">You can change this permission in your device or browser settings.</p></div>
          <Button variant={enabled ? "outline" : "primary"} onClick={enabled ? disable : enable} loading={busy}>{enabled ? "Turn off" : "Enable on this device"}</Button>
        </div>
      )}
    </Card>
  );
}

function NotificationsTab() {
  const { prefs, set } = usePrefs();
  if (!prefs) return <ListSkeleton rows={4} />;
  const rows: [keyof Preferences, string, string][] = [
    ["notify_reactions", "Likes and reactions", "When someone reacts to your posts or stories."],
    ["notify_comments", "Comments and replies", "Discussion on your posts and comments."],
    ["notify_follows", "New followers", "When someone follows you."],
    ["notify_connections", "Connection requests", "Requests and acceptances."],
    ["notify_communities", "Community activity", "Joins and join requests for communities you run."],
    ["notify_mentions", "Mentions", "When someone @mentions you."],
    ["notify_events", "Events", "RSVPs to events you host."],
  ];
  return (
    <div className="space-y-4">
    <PushDeviceCard />
    <Card title="Notification preferences" description="Choose which activity creates a notification.">
      {rows.map(([k, l, d]) => <Toggle key={k} label={l} description={d} checked={prefs[k] as boolean} onChange={(v) => set(k, v as never)} />)}
    </Card>
    </div>
  );
}

function SecurityTab() {
  const { toast } = useToast();
  const [pw, setPw] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const router = useRouter();

  async function change() {
    setError(null);
    const p = passwordSchema.safeParse(pw);
    if (!p.success) return setError(p.error.issues[0].message);
    if (pw !== confirm) return setError("Passwords do not match.");
    setBusy(true);
    const { error } = await getBrowserClient().auth.updateUser({ password: pw });
    setBusy(false);
    if (error) return setError(errorMessage(error));
    setPw(""); setConfirm("");
    toast("Password updated");
  }
  async function signOutEverywhere() {
    await getBrowserClient().auth.signOut({ scope: "global" });
    router.replace("/sign-in");
    router.refresh();
  }
  return (
    <div className="space-y-4">
      <Card title="Change password">
        <div><Label htmlFor="pw1">New password</Label><Input id="pw1" type="password" autoComplete="new-password" value={pw} onChange={(e) => setPw(e.target.value)} /></div>
        <div><Label htmlFor="pw2">Confirm new password</Label><Input id="pw2" type="password" autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} /></div>
        <FieldError message={error} />
        <Button onClick={change} loading={busy} disabled={!pw}>Update password</Button>
      </Card>
      <Card title="Sessions" description="Sign out of every device where you are signed in, including this one."><Button variant="outline" onClick={signOutEverywhere}>Sign out everywhere</Button></Card>
    </div>
  );
}

function AppearanceTab() {
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const opts = [{ v: "light", l: "Light", i: Sun }, { v: "dark", l: "Dark", i: Moon }, { v: "system", l: "System", i: Monitor }];
  return (
    <Card title="Theme" description="Conectida follows your device by default.">
      <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Theme">
        {opts.map(({ v, l, i: Icon }) => (
          <button key={v} role="radio" aria-checked={mounted && theme === v} onClick={() => setTheme(v)} className={cn("flex flex-col items-center gap-2 rounded-xl border p-4 text-sm font-semibold", mounted && theme === v ? "border-primary bg-primary/5 text-primary" : "border-border hover:bg-muted")}>
            <Icon className="size-5" />{l}
          </button>
        ))}
      </div>
    </Card>
  );
}

function BlockedTab() {
  const { me } = useViewer();
  const { toast } = useToast();
  const [rows, setRows] = useState<{ blocked_id: string; kind: string; person: PersonLite }[] | null>(null);
  useEffect(() => {
    getBrowserClient().from("blocks").select("blocked_id, kind, person:profiles!blocks_blocked_id_fkey(id, username, display_name, avatar_url, is_verified, account_type)").eq("blocker_id", me.id)
      .then(({ data }) => setRows((data ?? []) as any));
  }, [me.id]);
  async function unblock(id: string) {
    const { error } = await getBrowserClient().from("blocks").delete().eq("blocker_id", me.id).eq("blocked_id", id);
    if (error) return toast(errorMessage(error), "error");
    setRows((r) => r?.filter((x) => x.blocked_id !== id) ?? r);
    toast("Removed");
  }
  return (
    <Card title="Blocked and restricted accounts" description="Blocked people cannot see your posts or message you. Restricted accounts are hidden from your feeds and cannot message you.">
      {!rows ? <ListSkeleton rows={2} /> : rows.length === 0 ? <EmptyState icon={<Ban />} title="No blocked accounts" className="py-6" /> : (
        <ul className="space-y-3">
          {rows.map((r) => (
            <li key={r.blocked_id} className="flex items-center gap-3">
              <Avatar src={r.person?.avatar_url} name={r.person?.display_name ?? "?"} />
              <Link href={`/profile/${r.person?.username}`} className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold">{r.person?.display_name}</span><span className="block text-xs capitalize text-muted-foreground">{r.kind === "restrict" ? "Restricted" : "Blocked"}</span></Link>
              <Button size="sm" variant="outline" onClick={() => unblock(r.blocked_id)}>{r.kind === "restrict" ? "Unrestrict" : "Unblock"}</Button>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

function DangerTab() {
  const { me } = useViewer();
  const { toast } = useToast();
  const router = useRouter();
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState<"deactivate" | "delete" | null>(null);

  async function signOut() {
    await getBrowserClient().auth.signOut();
    router.replace("/sign-in");
    router.refresh();
  }
  async function deactivate() {
    if (!window.confirm("Deactivate your account? Your profile is hidden until you sign in again.")) return;
    setBusy("deactivate");
    const { error } = await getBrowserClient().from("profiles").update({ deactivated_at: new Date().toISOString() }).eq("id", me.id);
    if (error) { setBusy(null); return toast(errorMessage(error), "error"); }
    await signOut();
  }
  async function remove() {
    setBusy("delete");
    const { error } = await getBrowserClient().rpc("delete_my_account");
    if (error) { setBusy(null); return toast(errorMessage(error), "error"); }
    await signOut();
  }
  return (
    <div className="space-y-4">
      <Card title="Deactivate account" description="Hide your profile and posts. Signing back in reactivates it. Nothing is deleted.">
        <Button variant="outline" onClick={deactivate} loading={busy === "deactivate"}>Deactivate my account</Button>
      </Card>
      <section className="card space-y-4 border-danger/40 p-4 sm:p-5">
        <div><h2 className="text-base font-bold text-danger">Delete account</h2><p className="text-sm text-muted-foreground">Permanently deletes your profile, posts, messages and connections. This cannot be undone.</p></div>
        <div><Label htmlFor="del">Type <strong>DELETE</strong> to confirm</Label><Input id="del" value={confirm} onChange={(e) => setConfirm(e.target.value)} autoComplete="off" /></div>
        <Button variant="danger" onClick={remove} disabled={confirm !== "DELETE"} loading={busy === "delete"}>Delete my account permanently</Button>
      </section>
    </div>
  );
}

export function SettingsView({ initialTab }: { initialTab?: string }) {
  const { me } = useViewer();
  const [tab, setTab] = useState<string>(TABS.some((t) => t.id === initialTab) ? initialTab! : "account");
  return (
    <div className="grid gap-4 md:grid-cols-[13rem_1fr]">
      <nav aria-label="Settings sections" className="scroll-hide -mx-3 flex gap-1 overflow-x-auto px-3 md:mx-0 md:flex-col md:px-0">
        {TABS.map(({ id, label, icon: Icon }) => (
          <button key={id} onClick={() => setTab(id)} aria-current={tab === id ? "page" : undefined} className={cn("flex shrink-0 items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-semibold transition-colors [&_svg]:size-4", tab === id ? "bg-primary/10 text-primary" : "text-foreground/80 hover:bg-muted")}>
            <Icon />{label}
          </button>
        ))}
      </nav>
      <div className="min-w-0">
        {tab === "account" && <AccountTab />}
        {tab === "profile" && <Card title="Profile" description="Photo, cover, bio, location, links and interests."><Button asChild><Link href={`/profile/${me.username}`}>Edit on your profile</Link></Button></Card>}
        {tab === "privacy" && <PrivacyTab />}
        {tab === "security" && <SecurityTab />}
        {tab === "notifications" && <NotificationsTab />}
        {tab === "appearance" && <AppearanceTab />}
        {tab === "blocked" && <BlockedTab />}
        {tab === "danger" && <DangerTab />}
      </div>
    </div>
  );
}
