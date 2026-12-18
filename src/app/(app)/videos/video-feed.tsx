"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Bookmark, Heart, MessageCircle, Share2, Video, Volume2, VolumeX } from "lucide-react";
import { Avatar, VerifiedBadge } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { EmptyState, ErrorState, Spinner } from "@/components/ui/states";
import { useToast } from "@/components/ui/toast";
import { FollowButton } from "@/components/social/follow-button";
import { useComposer } from "@/components/feed/composer-context";
import { RichText } from "@/components/feed/rich-text";
import { useViewer } from "@/hooks/use-viewer";
import { fetchPosts } from "@/lib/data/posts";
import { getBrowserClient } from "@/lib/supabase/client";
import { cn, errorMessage, formatCount } from "@/lib/utils";
import type { Post } from "@/lib/types";

function VideoItem({ post, muted, onToggleMute }: { post: Post; muted: boolean; onToggleMute: () => void }) {
  const { me } = useViewer();
  const { toast } = useToast();
  const ref = useRef<HTMLVideoElement>(null);
  const [liked, setLiked] = useState(post.my_reaction === "love" || post.my_reaction === "like");
  const [count, setCount] = useState(post.reaction_count);
  const [saved, setSaved] = useState(!!post.saved);
  const video = post.media.find((m) => m.media_type === "video")!;

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting && entry.intersectionRatio > 0.6) el.play().catch(() => {});
      else el.pause();
    }, { threshold: [0, 0.6, 1] });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  async function like() {
    const supabase = getBrowserClient();
    const next = !liked;
    setLiked(next);
    setCount((c) => c + (next ? 1 : -1));
    const { error } = next
      ? await supabase.from("reactions").insert({ user_id: me.id, post_id: post.id, kind: "love" })
      : await supabase.from("reactions").delete().eq("user_id", me.id).eq("post_id", post.id);
    if (error && error.code !== "23505") { setLiked(!next); setCount((c) => c + (next ? -1 : 1)); toast(errorMessage(error), "error"); }
  }

  async function save() {
    const supabase = getBrowserClient();
    const next = !saved;
    setSaved(next);
    const { error } = next
      ? await supabase.from("saved_items").insert({ user_id: me.id, item_type: "post", item_id: post.id })
      : await supabase.from("saved_items").delete().eq("user_id", me.id).eq("item_type", "post").eq("item_id", post.id);
    if (error && error.code !== "23505") { setSaved(!next); toast(errorMessage(error), "error"); }
  }

  async function share() {
    const url = `${window.location.origin}/post/${post.id}`;
    try {
      if (navigator.share) await navigator.share({ url, title: `Video by ${post.author.display_name}` });
      else { await navigator.clipboard.writeText(url); toast("Link copied"); }
    } catch { /* dismissed */ }
  }

  return (
    <section className="relative h-full w-full snap-start snap-always overflow-hidden bg-black sm:rounded-2xl" aria-label={`Video by ${post.author.display_name}`}>
      <video ref={ref} src={video.url} className="size-full object-contain" loop playsInline muted={muted} preload="metadata" onClick={() => (ref.current?.paused ? ref.current.play() : ref.current?.pause())} />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent p-4 pr-16 text-white">
        <div className="pointer-events-auto flex items-center gap-2">
          <Link href={`/profile/${post.author.username}`} className="flex min-w-0 items-center gap-2">
            <Avatar src={post.author.avatar_url} name={post.author.display_name} size="sm" />
            <span className="flex items-center gap-1 truncate text-sm font-bold">{post.author.display_name}{post.author.is_verified && <VerifiedBadge className="text-white" />}</span>
          </Link>
          {post.author_id !== me.id && <FollowButton userId={post.author_id} initialFollowing={!!post.following_author} />}
        </div>
        {post.body && <div className="pointer-events-auto mt-2 line-clamp-3 text-sm [&_a]:text-accent"><RichText text={post.body} /></div>}
      </div>
      <div className="absolute bottom-4 right-2 flex flex-col items-center gap-3 text-white">
        <Rail onClick={like} label={liked ? "Remove like" : "Like"} pressed={liked} count={count}><Heart className={cn("size-6", liked && "fill-red-500 text-red-500")} /></Rail>
        <Rail href={`/post/${post.id}`} label="Comments" count={post.comment_count}><MessageCircle className="size-6" /></Rail>
        <Rail onClick={save} label={saved ? "Remove bookmark" : "Bookmark"} pressed={saved}><Bookmark className={cn("size-6", saved && "fill-accent text-accent")} /></Rail>
        <Rail onClick={share} label="Share"><Share2 className="size-6" /></Rail>
        <Rail onClick={onToggleMute} label={muted ? "Unmute" : "Mute"}>{muted ? <VolumeX className="size-6" /> : <Volume2 className="size-6" />}</Rail>
      </div>
    </section>
  );
}

function Rail({ children, label, count, onClick, href, pressed }: { children: React.ReactNode; label: string; count?: number; onClick?: () => void; href?: string; pressed?: boolean }) {
  const cls = "flex size-11 items-center justify-center rounded-full bg-black/40 backdrop-blur hover:bg-black/60";
  return (
    <div className="flex flex-col items-center gap-0.5">
      {href ? <Link href={href} aria-label={label} className={cls}>{children}</Link> : <button onClick={onClick} aria-label={label} aria-pressed={pressed} className={cls}>{children}</button>}
      {count !== undefined && <span className="text-xs font-semibold">{formatCount(count)}</span>}
    </div>
  );
}

export function VideoFeed() {
  const { me } = useViewer();
  const { openComposer } = useComposer();
  const [posts, setPosts] = useState<Post[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [more, setMore] = useState(false);
  const [error, setError] = useState(false);
  const [muted, setMuted] = useState(true);
  const sentinel = useRef<HTMLDivElement>(null);

  const load = useCallback(async (from: string | null) => {
    try {
      setError(false);
      from ? setMore(true) : setLoading(true);
      const res = await fetchPosts(getBrowserClient(), me.id, { videoOnly: true, sort: "top", offset: from ? Number(from) : 0 });
      setPosts((p) => (from ? [...p, ...res.posts.filter((x) => !p.some((y) => y.id === x.id))] : res.posts));
      setCursor(res.nextCursor);
    } catch { setError(true); } finally { setLoading(false); setMore(false); }
  }, [me.id]);

  useEffect(() => { load(null); }, [load]);

  useEffect(() => {
    const el = sentinel.current;
    if (!el || !cursor || more) return;
    const io = new IntersectionObserver((e) => e[0].isIntersecting && load(cursor), { rootMargin: "300px" });
    io.observe(el);
    return () => io.disconnect();
  }, [cursor, more, load]);

  const height = "h-[calc(100dvh-3.5rem-4rem)] lg:h-[calc(100dvh-4rem)]";

  if (loading) return <div className={cn("flex items-center justify-center", height)}><Spinner className="size-8" /></div>;
  if (error && !posts.length) return <div className={height}><ErrorState onRetry={() => load(null)} /></div>;
  if (!posts.length)
    return (
      <div className={cn("flex items-center justify-center px-4", height)}>
        <EmptyState icon={<Video />} title="No videos yet" description="Videos people post appear here. Share one from the Create post button." action={<Button onClick={() => openComposer({ kind: "video" })}>Share a video</Button>} />
      </div>
    );

  return (
    <div className={cn("mx-auto w-full max-w-[460px] snap-y snap-mandatory overflow-y-scroll scroll-hide sm:py-3", height)}>
      {posts.map((p) => (
        <div key={p.id} className="h-full w-full sm:pb-3"><VideoItem post={p} muted={muted} onToggleMute={() => setMuted((m) => !m)} /></div>
      ))}
      {cursor && <div ref={sentinel} className="flex h-16 items-center justify-center">{more && <Spinner />}</div>}
    </div>
  );
}
