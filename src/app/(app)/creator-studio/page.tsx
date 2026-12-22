"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { BarChart3, FileText, Users, TrendingUp, ArrowUpRight } from "lucide-react";
import { useViewer } from "@/hooks/use-viewer";
import { getBrowserClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { ListSkeleton } from "@/components/ui/states";

type PostRow = {
  id: string;
  title: string | null;
  body: string;
  reaction_count: number;
  comment_count: number;
  created_at: string;
};

function Metric({ label, value, detail, icon: Icon }: { label: string; value: string; detail: string; icon: typeof FileText }) {
  return (
    <section className="card space-y-3 p-4">
      <div className="flex items-center justify-between text-muted-foreground">
        <span className="text-sm font-medium">{label}</span>
        <Icon className="size-5" />
      </div>
      <p className="text-3xl font-bold tracking-tight">{value}</p>
      <p className="text-xs text-muted-foreground">{detail}</p>
    </section>
  );
}

export default function CreatorStudioPage() {
  const { me } = useViewer();
  const [posts, setPosts] = useState<PostRow[] | null>(null);
  const [followers, setFollowers] = useState(0);
  const [following, setFollowing] = useState(0);
  const [loadError, setLoadError] = useState<string | null>(null);
  const supabase = useMemo(() => getBrowserClient(), []);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoadError(null);
      const [postResult, followerResult, followingResult] = await Promise.all([
        supabase.from("posts").select("id,title,body,reaction_count,comment_count,created_at").eq("author_id", me.id).order("created_at", { ascending: false }).limit(100),
        supabase.from("follows").select("follower_id", { count: "exact", head: true }).eq("following_id", me.id),
        supabase.from("follows").select("following_id", { count: "exact", head: true }).eq("follower_id", me.id),
      ]);
      if (!active) return;
      if (postResult.error || followerResult.error || followingResult.error) {
        setLoadError("Some analytics could not be loaded. Please refresh and try again.");
      }
      setPosts((postResult.data ?? []) as PostRow[]);
      setFollowers(followerResult.count ?? 0);
      setFollowing(followingResult.count ?? 0);
    }
    void load();
    return () => { active = false; };
  }, [me.id, supabase]);

  const totals = useMemo(() => {
    const rows = posts ?? [];
    return {
      posts: rows.length,
      reactions: rows.reduce((sum, post) => sum + (post.reaction_count ?? 0), 0),
      comments: rows.reduce((sum, post) => sum + (post.comment_count ?? 0), 0),
    };
  }, [posts]);

  const topPosts = useMemo(() => [...(posts ?? [])]
    .sort((a, b) => (b.reaction_count + b.comment_count * 2) - (a.reaction_count + a.comment_count * 2))
    .slice(0, 5), [posts]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-primary">Creator tools</p>
          <h1 className="mt-1 text-2xl font-bold">Creator Studio</h1>
          <p className="mt-1 max-w-2xl text-sm text-muted-foreground">A clear view of your publishing activity and audience. Numbers come from your real Conectida account data.</p>
        </div>
        <Button asChild variant="outline"><Link href={`/profile/${me.username}`}>View profile <ArrowUpRight className="size-4" /></Link></Button>
      </div>

      {posts === null ? <ListSkeleton rows={4} /> : (
        <>
          {loadError && <p role="status" className="rounded-xl border border-border bg-muted p-3 text-sm text-muted-foreground">{loadError}</p>}
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <Metric label="Published posts" value={totals.posts.toLocaleString()} detail="Latest 100 posts" icon={FileText} />
            <Metric label="Followers" value={followers.toLocaleString()} detail="People following your profile" icon={Users} />
            <Metric label="Reactions" value={totals.reactions.toLocaleString()} detail="Across your latest posts" icon={TrendingUp} />
            <Metric label="Comments" value={totals.comments.toLocaleString()} detail={`${following.toLocaleString()} profiles you follow`} icon={BarChart3} />
          </div>

          <section className="card space-y-4 p-4 sm:p-5">
            <div>
              <h2 className="font-bold">Top performing posts</h2>
              <p className="text-sm text-muted-foreground">Ranked by reactions and comments, using the latest 100 posts.</p>
            </div>
            {topPosts.length === 0 ? (
              <div className="rounded-xl bg-muted/60 p-6 text-center">
                <FileText className="mx-auto mb-2 size-7 text-muted-foreground" />
                <p className="font-semibold">Your creator dashboard starts with your first post</p>
                <p className="mt-1 text-sm text-muted-foreground">Publish something and your activity will appear here.</p>
              </div>
            ) : (
              <div className="divide-y divide-border">
                {topPosts.map((post, index) => (
                  <div key={post.id} className="flex items-center gap-3 py-3">
                    <span className="grid size-8 shrink-0 place-items-center rounded-full bg-muted text-sm font-bold">{index + 1}</span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold">{post.title || post.body || "Untitled post"}</p>
                      <p className="text-xs text-muted-foreground">{new Date(post.created_at).toLocaleDateString()} · {post.reaction_count} reactions · {post.comment_count} comments</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
