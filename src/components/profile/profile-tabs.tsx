"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { FileText, ImageIcon, MessageSquare } from "lucide-react";
import { EmptyState, ListSkeleton } from "@/components/ui/states";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Feed } from "@/components/feed/feed";
import { OpportunityCard } from "@/components/opportunities/opportunity-card";
import { useViewer } from "@/hooks/use-viewer";
import { getBrowserClient } from "@/lib/supabase/client";
import { timeAgo } from "@/lib/utils";
import type { Opportunity, Profile } from "@/lib/types";
import type { OrgDetails } from "./edit-profile-dialog";

function About({ profile, org }: { profile: Profile; org: OrgDetails | null }) {
  const rows: [string, string | null | undefined][] = [
    ["Account type", profile.account_type],
    ["Category", profile.category],
    [profile.account_type === "organisation" ? "Tagline" : "Profession", profile.profession],
    ["Location", profile.location],
    ["Legal name", org?.legal_name],
    ["Industry", org?.industry],
    ["Size", org?.size],
    ["Founded", org?.founded_year ? String(org.founded_year) : null],
    ["Headquarters", org?.headquarters],
  ];
  const shown = rows.filter(([, v]) => v);
  return (
    <div className="card divide-y divide-border">
      {profile.bio && <div className="p-4"><h2 className="mb-1 text-sm font-bold">Bio</h2><p className="whitespace-pre-wrap text-sm">{profile.bio}</p></div>}
      <dl className="grid gap-x-6 gap-y-3 p-4 sm:grid-cols-2">
        {shown.map(([k, v]) => <div key={k}><dt className="text-xs text-muted-foreground">{k}</dt><dd className="text-sm font-medium capitalize">{v}</dd></div>)}
      </dl>
      {profile.interests.length > 0 && (
        <div className="p-4"><h2 className="mb-2 text-sm font-bold">Interests</h2><div className="flex flex-wrap gap-1.5">{profile.interests.map((i) => <span key={i} className="rounded-full bg-muted px-2.5 py-1 text-xs font-medium">{i}</span>)}</div></div>
      )}
    </div>
  );
}

function Activity({ userId }: { userId: string }) {
  const [items, setItems] = useState<any[] | null>(null);
  useEffect(() => {
    getBrowserClient()
      .from("comments")
      .select("id, body, created_at, post_id")
      .eq("author_id", userId)
      .order("created_at", { ascending: false })
      .limit(20)
      .then(({ data }) => setItems(data ?? []));
  }, [userId]);
  if (!items) return <div className="card p-4"><ListSkeleton /></div>;
  if (!items.length) return <div className="card"><EmptyState icon={<MessageSquare />} title="No recent activity" description="Comments and replies appear here." /></div>;
  return (
    <div className="card divide-y divide-border">
      {items.map((c) => (
        <Link key={c.id} href={`/post/${c.post_id}`} className="block p-4 hover:bg-muted/50">
          <p className="line-clamp-2 text-sm">{c.body}</p>
          <p className="mt-1 text-xs text-muted-foreground">Commented {timeAgo(c.created_at)} ago</p>
        </Link>
      ))}
    </div>
  );
}

function Opportunities({ userId }: { userId: string }) {
  const [items, setItems] = useState<Opportunity[]>([]);
  useEffect(() => {
    getBrowserClient().from("opportunities").select("*, poster:profiles!opportunities_poster_id_fkey(id, username, display_name, avatar_url, is_verified, account_type)").eq("poster_id", userId).eq("is_open", true).order("created_at", { ascending: false })
      .then(({ data }) => setItems((data ?? []) as unknown as Opportunity[]));
  }, [userId]);
  if (!items.length) return <div className="card"><EmptyState icon={<FileText />} title="No open opportunities" /></div>;
  return <div className="space-y-3">{items.map((o) => <OpportunityCard key={o.id} item={o} />)}</div>;
}

export function ProfileTabs({ profile, organisation }: { profile: Profile; organisation: OrgDetails | null }) {
  const { me } = useViewer();
  const isMe = me.id === profile.id;
  const canPost = profile.account_type !== "personal";
  return (
    <Tabs defaultValue="posts">
      <TabsList className="card rounded-b-none border-b-0 px-1" aria-label="Profile sections">
        <TabsTrigger value="posts">Posts</TabsTrigger>
        <TabsTrigger value="media">Media</TabsTrigger>
        <TabsTrigger value="about">About</TabsTrigger>
        <TabsTrigger value="activity">Activity</TabsTrigger>
        {canPost && <TabsTrigger value="opportunities">Opportunities</TabsTrigger>}
      </TabsList>
      <div className="mt-3">
        <TabsContent value="posts"><Feed query={{ authorId: profile.id }} empty={<EmptyState icon={<FileText />} title="No posts yet" description={isMe ? "Share your first post from the Create post button." : `${profile.display_name} has not posted yet.`} />} /></TabsContent>
        <TabsContent value="media"><Feed query={{ authorId: profile.id, mediaOnly: true }} empty={<EmptyState icon={<ImageIcon />} title="No media yet" description="Photos and videos appear here." />} /></TabsContent>
        <TabsContent value="about"><About profile={profile} org={organisation} /></TabsContent>
        <TabsContent value="activity"><Activity userId={profile.id} /></TabsContent>
        {canPost && <TabsContent value="opportunities"><Opportunities userId={profile.id} /></TabsContent>}
      </div>
    </Tabs>
  );
}
