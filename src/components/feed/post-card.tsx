"use client";

import { useState } from "react";
import Link from "next/link";
import { Bookmark, Flag, Link2, MessageCircle, MoreHorizontal, Repeat2, Share2, SmilePlus, Trash2, UserCheck, UserPlus, Megaphone, HelpCircle, FileText, ExternalLink, Languages } from "lucide-react";
import { Avatar, VerifiedBadge } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useToast } from "@/components/ui/toast";
import { ReportDialog, type ReportTarget } from "@/components/social/report-dialog";
import { CommentThread } from "./comment-thread";
import { MediaGrid } from "./media-grid";
import { RichText } from "./rich-text";
import { useViewer } from "@/hooks/use-viewer";
import { REACTIONS } from "@/lib/constants";
import { getBrowserClient } from "@/lib/supabase/client";
import { cn, errorMessage, formatCount, timeAgo } from "@/lib/utils";
import type { Post } from "@/lib/types";

const KIND_BADGE: Record<string, { label: string; icon: React.ReactNode } | undefined> = {
  question: { label: "Question", icon: <HelpCircle className="size-3.5" /> },
  article: { label: "Article", icon: <FileText className="size-3.5" /> },
  announcement: { label: "Announcement", icon: <Megaphone className="size-3.5" /> },
};

function Author({ post, actions }: { post: Pick<Post, "author" | "created_at" | "author_id"> & { community?: Post["community"] }; actions?: React.ReactNode }) {
  const authorName = post.author.display_name || "Former member";
  return (
    <div className="flex items-center gap-3">
      {post.author.username ? (
        <Link href={`/profile/${post.author.username}`} className="shrink-0"><Avatar src={post.author.avatar_url} name={authorName} /></Link>
      ) : (
        <Avatar src={post.author.avatar_url} name={authorName} />
      )}
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1 text-sm font-semibold">
          {post.author.username
            ? <Link href={`/profile/${post.author.username}`} className="truncate hover:underline">{authorName}</Link>
            : <span className="truncate">{authorName}</span>}
          {post.author.is_verified && <VerifiedBadge />}
        </div>
        <p className="truncate text-xs text-muted-foreground">
          {post.author.username ? `@${post.author.username}` : "Account unavailable"} · {timeAgo(post.created_at)}
          {post.community && <> · <Link href={`/communities/${post.community.slug}`} className="font-medium text-primary hover:underline">{post.community.name}</Link></>}
        </p>
      </div>
      {actions}
    </div>
  );
}

function PostContent({ post, full }: { post: Pick<Post, "kind" | "title" | "body" | "link_url" | "media">; full?: boolean }) {
  const [expanded, setExpanded] = useState(false);
  const long = post.body.length > 320 && !full;
  const body = long && !expanded ? post.body.slice(0, 320).trimEnd() + "…" : post.body;
  const badge = KIND_BADGE[post.kind];
  let host = "";
  if (post.link_url) {
    try { host = new URL(post.link_url).hostname.replace(/^www\./, ""); } catch { host = post.link_url; }
  }
  return (
    <>
      {badge && (
        <span className="mt-3 inline-flex items-center gap-1 rounded-full bg-accent/15 px-2.5 py-0.5 text-xs font-semibold text-accent-foreground dark:text-accent">{badge.icon}{badge.label}</span>
      )}
      {post.title && <h3 className={cn("text-base font-bold leading-snug", badge ? "mt-2" : "mt-3")}>{post.title}</h3>}
      {post.body && <RichText text={body} className={cn("text-[15px] leading-relaxed", post.title || badge ? "mt-1.5" : "mt-3")} />}
      {long && <button onClick={() => setExpanded((e) => !e)} className="mt-1 text-sm font-semibold text-primary">{expanded ? "Show less" : "Read more"}</button>}
      {post.link_url && (
        <a href={post.link_url} target="_blank" rel="noopener noreferrer nofollow" className="mt-3 flex items-center gap-3 rounded-xl border border-border bg-muted/50 px-3.5 py-3 transition-colors hover:bg-muted">
          <ExternalLink className="size-4 shrink-0 text-primary" />
          <span className="min-w-0"><span className="block truncate text-sm font-semibold">{host}</span><span className="block truncate text-xs text-muted-foreground">{post.link_url}</span></span>
        </a>
      )}
      <MediaGrid media={post.media} />
    </>
  );
}

function Poll({ post, onVote, isAuthor }: { post: Post; onVote: (optionId: string) => void; isAuthor: boolean }) {
  const total = post.options.reduce((s, o) => s + o.vote_count, 0);
  const voted = !!post.my_vote || isAuthor;
  return (
    <div className="mt-3 space-y-2" role="group" aria-label="Poll">
      {post.options.map((o) => {
        const pct = total ? Math.round((o.vote_count / total) * 100) : 0;
        const mine = post.my_vote === o.id;
        return voted ? (
          <div key={o.id} className="relative overflow-hidden rounded-xl border border-border px-3.5 py-2.5 text-sm">
            <div className={cn("absolute inset-y-0 left-0", mine ? "bg-primary/20" : "bg-muted")} style={{ width: `${pct}%` }} />
            <div className="relative flex justify-between gap-3"><span className={cn(mine && "font-semibold")}>{o.label}{mine && " ✓"}</span><span className="font-semibold">{pct}%</span></div>
          </div>
        ) : (
          <button key={o.id} onClick={() => onVote(o.id)} className="w-full rounded-xl border border-primary/40 px-3.5 py-2.5 text-left text-sm font-medium text-primary transition-colors hover:bg-primary/5">{o.label}</button>
        );
      })}
      <p className="text-xs text-muted-foreground">{formatCount(total)} vote{total === 1 ? "" : "s"}{!voted && " · Vote to see results"}</p>
    </div>
  );
}

export function PostCard({ post: initial, onDeleted, defaultOpen }: { post: Post; onDeleted?: (id: string) => void; defaultOpen?: boolean }) {
  const { me } = useViewer();
  const { toast } = useToast();
  const supabase = getBrowserClient();
  const [post, setPost] = useState(initial);
  const [showComments, setShowComments] = useState(!!defaultOpen);
  const [report, setReport] = useState<ReportTarget | null>(null);
  const [translatedBody, setTranslatedBody] = useState<string | null>(null);
  const [translating, setTranslating] = useState(false);
  const mine = post.author_id === me.id;
  const myReaction = REACTIONS.find((r) => r.kind === post.my_reaction);

  async function react(kind: string | null) {
    const prev = post.my_reaction ?? null;
    if (prev === kind) kind = null; // tapping the same reaction removes it
    setPost((p) => ({ ...p, my_reaction: kind, reaction_count: p.reaction_count + (kind && !prev ? 1 : !kind && prev ? -1 : 0) }));
    const { error } = !kind
      ? await supabase.from("reactions").delete().eq("user_id", me.id).eq("post_id", post.id)
      : prev
      ? await supabase.from("reactions").update({ kind }).eq("user_id", me.id).eq("post_id", post.id)
      : await supabase.from("reactions").insert({ user_id: me.id, post_id: post.id, kind });
    if (error) {
      toast(errorMessage(error), "error");
      setPost(initial);
    }
  }

  async function toggleSave() {
    const next = !post.saved;
    setPost((p) => ({ ...p, saved: next }));
    const { error } = next
      ? await supabase.from("saved_items").insert({ user_id: me.id, item_type: "post", item_id: post.id })
      : await supabase.from("saved_items").delete().eq("user_id", me.id).eq("item_type", "post").eq("item_id", post.id);
    if (error && error.code !== "23505") {
      setPost((p) => ({ ...p, saved: !next }));
      toast(errorMessage(error), "error");
    } else toast(next ? "Saved to your bookmarks" : "Removed from bookmarks");
  }

  async function toggleRepost() {
    const target = post.id;
    const next = !post.my_repost;
    setPost((p) => ({ ...p, my_repost: next, repost_count: p.repost_count + (next ? 1 : -1) }));
    const { error } = next
      ? await supabase.from("posts").insert({ author_id: me.id, kind: "text", body: "", repost_of: target })
      : await supabase.from("posts").delete().eq("author_id", me.id).eq("repost_of", target);
    if (error) {
      setPost((p) => ({ ...p, my_repost: !next, repost_count: p.repost_count + (next ? -1 : 1) }));
      toast(errorMessage(error), "error");
    } else toast(next ? "Reposted to your profile" : "Repost removed");
  }

  async function vote(optionId: string) {
    setPost((p) => ({ ...p, my_vote: optionId, options: p.options.map((o) => (o.id === optionId ? { ...o, vote_count: o.vote_count + 1 } : o)) }));
    const { error } = await supabase.from("poll_votes").insert({ post_id: post.id, option_id: optionId, user_id: me.id });
    if (error) {
      toast(errorMessage(error), "error");
      setPost(initial);
    }
  }

  async function translatePost() {
    if (translatedBody) { setTranslatedBody(null); return; }
    const target = (navigator.language || "en").split("-")[0].toLowerCase();
    if (!post.body.trim()) return;
    setTranslating(true);
    try {
      const response = await fetch("/api/translate", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text: post.body, target }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Translation failed.");
      setTranslatedBody(data.translation);
    } catch (e) { toast(e instanceof Error ? e.message : "Could not translate this post.", "error"); }
    finally { setTranslating(false); }
  }

  async function share() {
    const url = `${window.location.origin}/post/${post.id}`;
    try {
      if (navigator.share) await navigator.share({ title: `Post by ${post.author.display_name}`, url });
      else {
        await navigator.clipboard.writeText(url);
        toast("Link copied");
      }
    } catch { /* share dismissed */ }
  }

  async function remove() {
    if (!window.confirm("Delete this post? This cannot be undone.")) return;
    const { error } = await supabase.from("posts").delete().eq("id", post.id);
    if (error) return toast(errorMessage(error), "error");
    toast("Post deleted");
    onDeleted?.(post.id);
  }

  const isRepost = !!post.repost_of;

  return (
    <article className="card animate-fade-in" aria-label={`Post by ${post.author.display_name}`}>
      <div className="px-4 pt-4">
        <Author
          post={post}
          actions={
            <div className="flex shrink-0 items-center gap-1">
              {!mine && <FollowInline authorId={post.author_id} following={!!post.following_author} onChange={(f) => setPost((p) => ({ ...p, following_author: f }))} />}
              <DropdownMenu>
                <DropdownMenuTrigger asChild><Button variant="ghost" size="icon-sm" aria-label="Post options"><MoreHorizontal /></Button></DropdownMenuTrigger>
                <DropdownMenuContent>
                  <DropdownMenuItem onSelect={toggleSave}><Bookmark /> {post.saved ? "Remove bookmark" : "Bookmark"}</DropdownMenuItem>
                  <DropdownMenuItem onSelect={async () => { await navigator.clipboard.writeText(`${window.location.origin}/post/${post.id}`); toast("Link copied"); }}><Link2 /> Copy link</DropdownMenuItem>
                  <DropdownMenuSeparator />
                  {mine ? (
                    <DropdownMenuItem danger onSelect={remove}><Trash2 /> Delete post</DropdownMenuItem>
                  ) : (
                    <DropdownMenuItem danger onSelect={() => setReport({ type: "post", id: post.id, communityId: post.community_id })}><Flag /> Report post</DropdownMenuItem>
                  )}
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          }
        />
      </div>
      <div className="px-4">
        {isRepost && (
          <p className="mt-3 flex items-center gap-1.5 text-xs font-medium text-muted-foreground"><Repeat2 className="size-3.5" /> Reposted</p>
        )}
        {isRepost ? (
          post.original ? (
            <div className="mt-1 rounded-xl border border-border p-3">
              <Author post={post.original as Post} />
              <PostContent post={post.original as Post} />
              <Link href={`/post/${post.original.id}`} className="mt-2 inline-block text-xs font-semibold text-primary hover:underline">View original post</Link>
            </div>
          ) : (
            <p className="mt-2 rounded-xl border border-dashed border-border p-3 text-sm text-muted-foreground">The original post is no longer available.</p>
          )
        ) : (
          <PostContent post={post} full={defaultOpen} />
        )}
        {post.kind === "poll" && post.options.length > 0 && <Poll post={post} onVote={vote} isAuthor={mine} />}\n        {translatedBody && <div className="mt-3 rounded-xl border border-primary/20 bg-primary/5 p-3"><p className="mb-1 text-xs font-semibold text-primary">Translated · {navigator.language || "your language"}</p><p className="whitespace-pre-wrap text-sm leading-relaxed">{translatedBody}</p></div>}
      </div>

      {(post.reaction_count > 0 || post.comment_count > 0 || post.repost_count > 0) && (
        <div className="flex items-center justify-between px-4 pt-3 text-xs text-muted-foreground">
          <span>{post.reaction_count > 0 && `${formatCount(post.reaction_count)} reaction${post.reaction_count === 1 ? "" : "s"}`}</span>
          <span className="flex gap-3">
            {post.comment_count > 0 && <button onClick={() => setShowComments((s) => !s)} className="hover:underline">{formatCount(post.comment_count)} comment{post.comment_count === 1 ? "" : "s"}</button>}
            {post.repost_count > 0 && <span>{formatCount(post.repost_count)} repost{post.repost_count === 1 ? "" : "s"}</span>}
          </span>
        </div>
      )}

      <div className="mx-2 mt-2 flex items-center justify-between border-t border-border py-1">
        <div className="flex">
          <Button variant="ghost" size="sm" onClick={() => react(post.my_reaction ? null : "like")} aria-pressed={!!post.my_reaction} className={cn("rounded-r-none px-2.5", post.my_reaction && "text-primary")}>
            <span className="text-base leading-none">{myReaction ? myReaction.emoji : "👍"}</span>
            <span className="hidden sm:inline">{myReaction ? myReaction.label : "Like"}</span>
          </Button>
          <DropdownMenu>
            <DropdownMenuTrigger asChild><Button variant="ghost" size="icon-sm" aria-label="Choose a reaction" className="rounded-l-none"><SmilePlus /></Button></DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="flex min-w-0 gap-0.5 p-1.5">
              {REACTIONS.map((r) => (
                <DropdownMenuItem key={r.kind} aria-label={r.label} onSelect={() => react(r.kind)} className="size-10 justify-center p-0 text-xl">{r.emoji}</DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
        <Button variant="ghost" size="sm" onClick={() => setShowComments((s) => !s)} aria-expanded={showComments}><MessageCircle /><span className="hidden sm:inline">Comment</span></Button>\n        {post.body.trim() && <Button variant="ghost" size="sm" onClick={translatePost} loading={translating} aria-label={translatedBody ? "Show original post" : "Translate post"}><Languages /><span className="hidden sm:inline">{translatedBody ? "Original" : "Translate"}</span></Button>}
        <Button variant="ghost" size="sm" onClick={toggleRepost} aria-pressed={!!post.my_repost} className={cn(post.my_repost && "text-primary")}><Repeat2 /><span className="hidden sm:inline">{post.my_repost ? "Reposted" : "Repost"}</span></Button>
        <Button variant="ghost" size="sm" onClick={share}><Share2 /><span className="hidden sm:inline">Share</span></Button>
        <Button variant="ghost" size="icon-sm" onClick={toggleSave} aria-pressed={!!post.saved} aria-label={post.saved ? "Remove bookmark" : "Bookmark"} className={cn(post.saved && "text-accent")}><Bookmark className={cn(post.saved && "fill-current")} /></Button>
      </div>

      {showComments && <CommentThread postId={post.id} communityId={post.community_id} onCountChange={(d) => setPost((p) => ({ ...p, comment_count: Math.max(0, p.comment_count + d) }))} />}
      <ReportDialog target={report} onClose={() => setReport(null)} />
    </article>
  );
}

function FollowInline({ authorId, following, onChange }: { authorId: string; following: boolean; onChange: (f: boolean) => void }) {
  const { me } = useViewer();
  const { toast } = useToast();
  const [busy, setBusy] = useState(false);
  async function toggle() {
    setBusy(true);
    const supabase = getBrowserClient();
    const { error } = following
      ? await supabase.from("follows").delete().eq("follower_id", me.id).eq("following_id", authorId)
      : await supabase.from("follows").insert({ follower_id: me.id, following_id: authorId });
    setBusy(false);
    if (error && error.code !== "23505") return toast(errorMessage(error), "error");
    onChange(!following);
  }
  return (
    <Button variant={following ? "ghost" : "outline"} size="sm" onClick={toggle} loading={busy} aria-pressed={following} className="h-8">
      {following ? <UserCheck /> : <UserPlus />}<span className="hidden sm:inline">{following ? "Following" : "Follow"}</span>
    </Button>
  );
}
