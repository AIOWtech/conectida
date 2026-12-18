"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AtSign, Bell, CalendarCheck, Check, Heart, Layers, MessageCircle, Reply, Settings, UserPlus, Users } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { EmptyState, ErrorState, ListSkeleton } from "@/components/ui/states";
import { useToast } from "@/components/ui/toast";
import { useViewer } from "@/hooks/use-viewer";
import { refreshUnread } from "@/hooks/use-unread";
import { getBrowserClient } from "@/lib/supabase/client";
import { cn, errorMessage, timeAgo } from "@/lib/utils";
import type { NotificationItem } from "@/lib/types";

const META: Record<string, { icon: React.ReactNode; text: string; cat: string; href: (n: NotificationItem) => string }> = {
  reaction: { icon: <Heart />, text: "reacted to your post", cat: "reactions", href: (n) => (n.post_id ? `/post/${n.post_id}` : "/") },
  comment: { icon: <MessageCircle />, text: "commented on your post", cat: "comments", href: (n) => `/post/${n.post_id}` },
  reply: { icon: <Reply />, text: "replied to your comment", cat: "comments", href: (n) => `/post/${n.post_id}` },
  follow: { icon: <UserPlus />, text: "started following you", cat: "connections", href: (n) => `/profile/${n.actor?.username}` },
  connection_request: { icon: <Users />, text: "sent you a connection request", cat: "connections", href: () => "/connections" },
  connection_accepted: { icon: <Check />, text: "accepted your connection request", cat: "connections", href: (n) => `/profile/${n.actor?.username}` },
  community_join: { icon: <Layers />, text: "joined your community", cat: "communities", href: (n) => (n.community ? `/communities/${n.community.slug}` : "/communities") },
  community_request: { icon: <Layers />, text: "asked to join your community", cat: "communities", href: (n) => (n.community ? `/communities/${n.community.slug}` : "/communities") },
  mention: { icon: <AtSign />, text: "mentioned you", cat: "mentions", href: (n) => `/post/${n.post_id}` },
  event_rsvp: { icon: <CalendarCheck />, text: "is going to your event", cat: "events", href: (n) => `/events/${n.event_id}` },
  story_reply: { icon: <MessageCircle />, text: "replied to your story", cat: "reactions", href: () => "/" },
  story_reaction: { icon: <Heart />, text: "reacted to your story", cat: "reactions", href: () => "/" },
};

const FILTERS = [
  { v: "all", l: "All" }, { v: "reactions", l: "Reactions" }, { v: "comments", l: "Comments" }, { v: "connections", l: "People" },
  { v: "communities", l: "Communities" }, { v: "mentions", l: "Mentions" }, { v: "events", l: "Events" },
];

export function NotificationList() {
  const { me } = useViewer();
  const { toast } = useToast();
  const router = useRouter();
  const [items, setItems] = useState<NotificationItem[] | null>(null);
  const [error, setError] = useState(false);
  const [filter, setFilter] = useState("all");

  const load = useCallback(async () => {
    const { data, error } = await getBrowserClient()
      .from("notifications")
      .select("*, actor:profiles!notifications_actor_id_fkey(id, username, display_name, avatar_url, is_verified, account_type), community:communities!notifications_community_id_fkey(slug, name)")
      .eq("user_id", me.id)
      .order("created_at", { ascending: false })
      .limit(100);
    if (error) return setError(true);
    setError(false);
    setItems((data ?? []) as unknown as NotificationItem[]);
  }, [me.id]);

  useEffect(() => {
    load();
    const supabase = getBrowserClient();
    const ch = supabase.channel(`notif-list:${me.id}`).on("postgres_changes", { event: "INSERT", schema: "public", table: "notifications", filter: `user_id=eq.${me.id}` }, load).subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [load, me.id]);

  async function markRead(ids: string[]) {
    if (!ids.length) return;
    const now = new Date().toISOString();
    setItems((l) => l?.map((n) => (ids.includes(n.id) ? { ...n, read_at: n.read_at ?? now } : n)) ?? l);
    const { error } = await getBrowserClient().from("notifications").update({ read_at: now }).in("id", ids);
    if (error) toast(errorMessage(error), "error");
    refreshUnread();
  }

  if (error) return <div className="card"><ErrorState onRetry={load} /></div>;
  if (!items) return <div className="card p-4"><ListSkeleton rows={6} /></div>;

  const shown = items.filter((n) => filter === "all" || META[n.type]?.cat === filter);
  const unread = items.filter((n) => !n.read_at);

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="scroll-hide -mx-1 flex gap-1.5 overflow-x-auto px-1" role="tablist" aria-label="Notification categories">
          {FILTERS.map((f) => (
            <button key={f.v} role="tab" aria-selected={filter === f.v} onClick={() => setFilter(f.v)}
              className={cn("shrink-0 rounded-full border px-3 py-1.5 text-sm font-semibold", filter === f.v ? "border-primary bg-primary text-primary-foreground" : "border-border bg-surface hover:bg-muted")}>{f.l}</button>
          ))}
        </div>
        <Button variant="ghost" size="icon" asChild aria-label="Notification settings"><Link href="/settings?tab=notifications"><Settings className="size-4" /></Link></Button>
      </div>
      {unread.length > 0 && <Button variant="outline" size="sm" onClick={() => markRead(unread.map((n) => n.id))}><Check /> Mark all {unread.length} as read</Button>}

      {shown.length === 0 ? (
        <div className="card"><EmptyState icon={<Bell />} title={filter === "all" ? "You are all caught up" : "Nothing in this category"} description="New activity will show up here as it happens." /></div>
      ) : (
        <ul className="card divide-y divide-border overflow-hidden">
          {shown.map((n) => {
            const m = META[n.type];
            if (!m) return null;
            return (
              <li key={n.id}>
                <button
                  onClick={() => { markRead(n.read_at ? [] : [n.id]); router.push(m.href(n)); }}
                  className={cn("flex w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-muted/60", !n.read_at && "bg-primary/5")}
                >
                  <span className="relative shrink-0">
                    <Avatar src={n.actor?.avatar_url} name={n.actor?.display_name ?? "Conectida"} />
                    <span className="absolute -bottom-1 -right-1 flex size-5 items-center justify-center rounded-full bg-primary text-primary-foreground ring-2 ring-surface [&_svg]:size-3">{m.icon}</span>
                  </span>
                  <span className="min-w-0 flex-1 text-sm">
                    <strong>{n.actor?.display_name ?? "Someone"}</strong> {m.text}
                    {n.community && <> in <strong>{n.community.name}</strong></>}
                    <span className="block text-xs text-muted-foreground">{timeAgo(n.created_at)}</span>
                  </span>
                  {!n.read_at && <span className="size-2.5 shrink-0 rounded-full bg-accent" aria-label="Unread" />}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
