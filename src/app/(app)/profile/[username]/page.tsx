import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { ProfileHeader } from "@/components/profile/profile-header";
import { ProfileTabs } from "@/components/profile/profile-tabs";
import type { Profile } from "@/lib/types";

export default async function ProfilePage({ params }: { params: Promise<{ username: string }> }) {
  const { username } = await params;
  const handle = decodeURIComponent(username).toLowerCase();
  if (!/^[a-z0-9_]{3,20}$/.test(handle)) notFound();

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const me = user!.id;

  const { data: profile } = await supabase.from("profiles").select("*").ilike("username", handle).maybeSingle<Profile>();
  if (!profile) notFound();
  const isMe = profile.id === me;

  const [{ data: myBlock }, { data: blockedEither }] = await Promise.all([
    supabase.from("blocks").select("kind").eq("blocker_id", me).eq("blocked_id", profile.id).maybeSingle(),
    supabase.rpc("is_blocked_between", { a: me, b: profile.id }),
  ]);
  if (!isMe && blockedEither && !myBlock) notFound();

  const [followers, following, posts, connCount, iFollow, conn, org, mutual] = await Promise.all([
    supabase.from("follows").select("follower_id", { count: "exact", head: true }).eq("following_id", profile.id),
    supabase.from("follows").select("following_id", { count: "exact", head: true }).eq("follower_id", profile.id),
    supabase.from("posts").select("id", { count: "exact", head: true }).eq("author_id", profile.id).is("community_id", null),
    supabase.from("connections").select("id", { count: "exact", head: true }).eq("status", "accepted").or(`requester_id.eq.${profile.id},addressee_id.eq.${profile.id}`),
    isMe ? Promise.resolve({ data: null }) : supabase.from("follows").select("follower_id").eq("follower_id", me).eq("following_id", profile.id).maybeSingle(),
    isMe ? Promise.resolve({ data: null }) : supabase.from("connections").select("id, requester_id, addressee_id, status").or(`and(requester_id.eq.${me},addressee_id.eq.${profile.id}),and(requester_id.eq.${profile.id},addressee_id.eq.${me})`).neq("status", "declined").maybeSingle(),
    profile.account_type === "organisation" ? supabase.from("organisations").select("*").eq("profile_id", profile.id).maybeSingle() : Promise.resolve({ data: null }),
    isMe ? Promise.resolve({ data: 0 }) : supabase.rpc("mutual_connection_count", { other: profile.id }),
  ]);

  const connection = conn.data as { id: string; requester_id: string; status: string } | null;
  const connectionState = !connection ? "none" : connection.status === "accepted" ? "connected" : connection.requester_id === me ? "sent" : "received";

  return (
    <div className="space-y-3">
      <ProfileHeader
        profile={profile}
        isMe={isMe}
        counts={{ followers: followers.count ?? 0, following: following.count ?? 0, posts: posts.count ?? 0, connections: connCount.count ?? 0 }}
        following={!!iFollow.data}
        connection={{ state: connectionState, id: connection?.id ?? null }}
        blockKind={(myBlock?.kind as "block" | "restrict" | undefined) ?? null}
        mutual={Number(mutual.data ?? 0)}
        organisation={org.data as any}
      />
      {myBlock?.kind === "block" ? (
        <div className="card p-8 text-center text-sm text-muted-foreground">You blocked this account. Unblock them to see their posts.</div>
      ) : (
        <ProfileTabs profile={profile} organisation={org.data as any} />
      )}
    </div>
  );
}
