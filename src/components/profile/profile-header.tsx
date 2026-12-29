"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Ban, Briefcase, Building2, CalendarDays, EyeOff, Flag, Globe, Link2, MapPin, MessageCircle, MoreHorizontal, Pencil, Sparkles } from "lucide-react";
import { Avatar, VerifiedBadge } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useToast } from "@/components/ui/toast";
import { ConnectButton, type ConnectionState } from "@/components/social/connect-button";
import { FollowButton } from "@/components/social/follow-button";
import { ReportDialog, type ReportTarget } from "@/components/social/report-dialog";
import { EditProfileDialog, type OrgDetails } from "./edit-profile-dialog";
import { FollowList } from "./follow-list";
import { useViewer } from "@/hooks/use-viewer";
import { getBrowserClient } from "@/lib/supabase/client";
import { errorMessage, formatCount } from "@/lib/utils";
import type { Profile } from "@/lib/types";

const TYPE_LABEL = { personal: "Personal", creator: "Creator", organisation: "Organisation" } as const;

export function ProfileHeader({ profile, isMe, counts, following, connection, blockKind: initialBlock, mutual, organisation }: {
  profile: Profile;
  isMe: boolean;
  counts: { followers: number; following: number; posts: number; connections: number };
  following: boolean;
  connection: { state: ConnectionState; id: string | null };
  blockKind: "block" | "restrict" | null;
  mutual: number;
  organisation: OrgDetails | null;
}) {
  const router = useRouter();
  const { me } = useViewer();
  const { toast } = useToast();
  const [edit, setEdit] = useState(false);
  const [report, setReport] = useState<ReportTarget | null>(null);
  const [list, setList] = useState<"followers" | "following" | null>(null);
  const [block, setBlock] = useState(initialBlock);
  const [messaging, setMessaging] = useState(false);
  const [followers, setFollowers] = useState(counts.followers);
  const supabase = getBrowserClient();

  async function message() {
    setMessaging(true);
    const { data, error } = await supabase.rpc("create_direct_conversation", { other: profile.id });
    setMessaging(false);
    if (error) return toast(errorMessage(error), "error");
    router.push(`/messages/${data}`);
  }

  async function setBlockKind(kind: "block" | "restrict" | null) {
    if (kind === "block" && !window.confirm(`Block @${profile.username}? You will no longer see each other's posts or be able to message.`)) return;
    const { error } = kind
      ? await supabase.from("blocks").upsert({ blocker_id: me.id, blocked_id: profile.id, kind }, { onConflict: "blocker_id,blocked_id" })
      : await supabase.from("blocks").delete().eq("blocker_id", me.id).eq("blocked_id", profile.id);
    if (error) return toast(errorMessage(error), "error");
    setBlock(kind);
    toast(kind === "block" ? "Account blocked" : kind === "restrict" ? "Account restricted" : "Restriction removed");
    router.refresh();
  }

  const stat = "rounded-lg px-2 py-1 text-left hover:bg-muted";
  return (
    <section className="card overflow-hidden" aria-label="Profile">
      <div className="h-32 bg-gradient-to-br from-primary/80 to-primary/40 sm:h-48">
        {profile.cover_url && <img src={profile.cover_url} alt="" className="size-full object-cover" />}
      </div>
      <div className="px-4 pb-4 sm:px-6">
        <div className="-mt-12 flex flex-wrap items-end justify-between gap-3 sm:-mt-14">
          <Avatar src={profile.avatar_url} name={profile.display_name} size="2xl" className="ring-4 ring-surface" />
          <div className="flex items-center gap-2 pb-1">
            {isMe ? (
              <Button variant="outline" onClick={() => setEdit(true)}><Pencil /> Edit profile</Button>
            ) : block === "block" ? (
              <Button variant="outline" onClick={() => setBlockKind(null)}>Unblock</Button>
            ) : (
              <>
                <FollowButton userId={profile.id} initialFollowing={following} size="md" onChange={(f) => setFollowers((n) => n + (f ? 1 : -1))} />
                {profile.account_type !== "organisation" && <ConnectButton userId={profile.id} initial={connection.state} connectionId={connection.id} size="md" />}
                {profile.is_verified && !me.is_verified ? <span className="rounded-lg border border-border px-3 py-2 text-xs text-muted-foreground">Premium required to message</span> : <Button variant="outline" size="icon" aria-label="Send message" onClick={message} loading={messaging}><MessageCircle className="size-4" /></Button>}
                <DropdownMenu>
                  <DropdownMenuTrigger asChild><Button variant="outline" size="icon" aria-label="More options"><MoreHorizontal className="size-4" /></Button></DropdownMenuTrigger>
                  <DropdownMenuContent>
                    <DropdownMenuItem onSelect={async () => { await navigator.clipboard.writeText(`${window.location.origin}/profile/${profile.username}`); toast("Profile link copied"); }}><Link2 /> Copy profile link</DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem onSelect={() => setBlockKind(block === "restrict" ? null : "restrict")}><EyeOff /> {block === "restrict" ? "Remove restriction" : "Restrict"}</DropdownMenuItem>
                    <DropdownMenuItem danger onSelect={() => setBlockKind("block")}><Ban /> Block</DropdownMenuItem>
                    <DropdownMenuItem danger onSelect={() => setReport({ type: "profile", id: profile.id })}><Flag /> Report</DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </>
            )}
          </div>
        </div>

        <div className="mt-3">
          <h1 className="flex items-center gap-1.5 text-xl font-extrabold tracking-tight sm:text-2xl">{profile.display_name}{profile.is_verified && <VerifiedBadge className="size-5" />}</h1>
          <p className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
            @{profile.username}
            <span className="rounded-full bg-primary/10 px-2 py-0.5 text-xs font-semibold text-primary">{TYPE_LABEL[profile.account_type]}{profile.category ? ` · ${profile.category}` : ""}</span>
            {block === "restrict" && <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-semibold">Restricted</span>}
          </p>
          {profile.bio && <p className="mt-3 whitespace-pre-wrap text-sm">{profile.bio}</p>}
          <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-sm text-muted-foreground [&_svg]:size-4 [&_span]:inline-flex [&_span]:items-center [&_span]:gap-1.5">
            {profile.profession && <span>{profile.account_type === "organisation" ? <Building2 /> : <Briefcase />}{profile.profession}</span>}
            {profile.location && <span><MapPin />{profile.location}</span>}
            {profile.website && <span><Globe /><a href={profile.website} target="_blank" rel="noopener noreferrer nofollow" className="font-medium text-primary hover:underline">{profile.website.replace(/^https?:\/\//, "")}</a></span>}
            <span><CalendarDays />Joined {new Date(profile.created_at).toLocaleDateString(undefined, { month: "long", year: "numeric" })}</span>
          </div>
          {profile.interests.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-1.5">{profile.interests.map((i) => <span key={i} className="rounded-full bg-muted px-2.5 py-1 text-xs font-medium">{i}</span>)}</div>
          )}
          {!isMe && mutual > 0 && <p className="mt-3 flex items-center gap-1.5 text-sm font-medium text-primary"><Sparkles className="size-4" />{mutual} mutual connection{mutual > 1 ? "s" : ""}</p>}
        </div>

        <div className="mt-4 flex flex-wrap gap-1 border-t border-border pt-3 text-sm">
          <span className={stat}><strong>{formatCount(counts.posts)}</strong> <span className="text-muted-foreground">posts</span></span>
          <button className={stat} onClick={() => setList("followers")}><strong>{formatCount(followers)}</strong> <span className="text-muted-foreground">followers</span></button>
          <button className={stat} onClick={() => setList("following")}><strong>{formatCount(counts.following)}</strong> <span className="text-muted-foreground">following</span></button>
          {profile.account_type !== "organisation" && <span className={stat}><strong>{formatCount(counts.connections)}</strong> <span className="text-muted-foreground">connections</span></span>}
        </div>
      </div>

      {isMe && edit && <EditProfileDialog profile={profile} organisation={organisation} onClose={() => setEdit(false)} />}
      {list && <FollowList userId={profile.id} kind={list} onClose={() => setList(null)} />}
      <ReportDialog target={report} onClose={() => setReport(null)} />
    </section>
  );
}
