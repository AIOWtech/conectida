"use client";

import { useState } from "react";
import { Lock, MessageSquarePlus, Shield } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/states";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Feed } from "@/components/feed/feed";
import { useComposer } from "@/components/feed/composer-context";
import { JoinButton, type Membership } from "@/components/social/join-button";
import { ReportDialog } from "@/components/social/report-dialog";
import { MemberDirectory } from "./member-directory";
import { ModerationPanel } from "./moderation-panel";
import { formatCount } from "@/lib/utils";
import type { Community } from "@/lib/types";

export function CommunityView({ community, role, status }: { community: Community; role: "owner" | "admin" | "moderator" | "member" | null; status: "active" | "pending" | "banned" | null }) {
  const { openComposer } = useComposer();
  const [membership, setMembership] = useState<Membership>(status === "active" ? "member" : status === "pending" ? "pending" : "none");
  const [reporting, setReporting] = useState(false);
  const isMember = membership === "member";
  const staff = isMember && (role === "owner" || role === "admin" || role === "moderator");
  const canSee = !community.is_private || isMember;

  return (
    <div className="space-y-3">
      <section className="card overflow-hidden">
        <div className="h-28 bg-gradient-to-br from-primary/80 to-primary/40 sm:h-40">{community.cover_url && <img src={community.cover_url} alt="" className="size-full object-cover" />}</div>
        <div className="space-y-3 p-4 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <h1 className="flex items-center gap-2 text-xl font-extrabold tracking-tight sm:text-2xl">{community.name}{community.is_private && <Lock className="size-4 text-muted-foreground" aria-label="Private community" />}</h1>
              <p className="text-sm text-muted-foreground">{formatCount(community.member_count)} member{community.member_count === 1 ? "" : "s"} · {community.is_private ? "Private" : "Public"}{community.category ? ` · ${community.category}` : ""}</p>
            </div>
            <div className="flex items-center gap-2">
              {isMember && <Button onClick={() => openComposer({ communityId: community.id })}><MessageSquarePlus /> New discussion</Button>}
              {role === "owner" && isMember ? <span className="rounded-full bg-primary/10 px-3 py-1.5 text-xs font-semibold text-primary">Owner</span> : <JoinButton communityId={community.id} isPrivate={community.is_private} initial={membership} size="md" onChange={setMembership} />}
            </div>
          </div>
          {community.description && <p className="whitespace-pre-wrap text-sm">{community.description}</p>}
        </div>
      </section>

      {!canSee ? (
        <div className="card"><EmptyState icon={<Lock />} title="This is a private community" description={membership === "pending" ? "Your request is waiting for an admin to approve it." : "Request to join to see discussions and members."} /></div>
      ) : (
        <Tabs defaultValue="feed">
          <TabsList className="card rounded-b-none border-b-0 px-1" aria-label="Community sections">
            <TabsTrigger value="feed">Discussions</TabsTrigger>
            <TabsTrigger value="members">Members</TabsTrigger>
            <TabsTrigger value="about">Rules &amp; about</TabsTrigger>
            {staff && <TabsTrigger value="moderation"><Shield className="mr-1 inline size-3.5" />Moderation</TabsTrigger>}
          </TabsList>
          <div className="mt-3">
            <TabsContent value="feed"><Feed query={{ communityId: community.id }} empty={<EmptyState icon={<MessageSquarePlus />} title="No discussions yet" description={isMember ? "Start the first conversation." : "Join to start a discussion."} action={isMember ? <Button onClick={() => openComposer({ communityId: community.id })}>New discussion</Button> : undefined} />} /></TabsContent>
            <TabsContent value="members"><MemberDirectory communityId={community.id} myRole={isMember ? role : null} /></TabsContent>
            <TabsContent value="about">
              <div className="card space-y-4 p-4">
                <div>
                  <h2 className="mb-2 text-sm font-bold">Community rules</h2>
                  {community.rules.length === 0 ? <p className="text-sm text-muted-foreground">The admins have not added any rules yet.</p> : <ol className="list-decimal space-y-1.5 pl-5 text-sm">{community.rules.map((r, i) => <li key={i}>{r}</li>)}</ol>}
                </div>
                <p className="text-xs text-muted-foreground">Created {new Date(community.created_at).toLocaleDateString(undefined, { dateStyle: "long" })}</p>
                {role !== "owner" && <Button variant="ghost" size="sm" onClick={() => setReporting(true)}>Report community</Button>}
              </div>
            </TabsContent>
            {staff && <TabsContent value="moderation"><ModerationPanel communityId={community.id} myRole={role!} /></TabsContent>}
          </div>
        </Tabs>
      )}
      <ReportDialog target={reporting ? { type: "community", id: community.id, communityId: community.id } : null} onClose={() => setReporting(false)} />
    </div>
  );
}
