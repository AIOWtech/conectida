"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Flag, Heart, Send, Trash2 } from "lucide-react";
import { Avatar, VerifiedBadge } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ErrorState, ListSkeleton } from "@/components/ui/states";
import { useToast } from "@/components/ui/toast";
import { ReportDialog, type ReportTarget } from "@/components/social/report-dialog";
import { RichText } from "./rich-text";
import { useViewer } from "@/hooks/use-viewer";
import { getBrowserClient } from "@/lib/supabase/client";
import { profileOrFormerMember } from "@/lib/data/people";
import { cn, errorMessage, timeAgo } from "@/lib/utils";
import type { Comment } from "@/lib/types";

type Node = Comment & { children: Node[] };

function buildTree(list: Comment[]): Node[] {
  const map = new Map<string, Node>(list.map((c) => [c.id, { ...c, children: [] }]));
  const roots: Node[] = [];
  map.forEach((n) => {
    const parent = n.parent_id ? map.get(n.parent_id) : undefined;
    if (parent) parent.children.push(n);
    else roots.push(n);
  });
  return roots;
}

export function CommentThread({ postId, communityId, onCountChange }: { postId: string; communityId?: string | null; onCountChange?: (delta: number) => void }) {
  const { me } = useViewer();
  const { toast } = useToast();
  const supabase = getBrowserClient();
  const [comments, setComments] = useState<Comment[] | null>(null);
  const [error, setError] = useState(false);
  const [text, setText] = useState("");
  const [replyTo, setReplyTo] = useState<{ id: string; name: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [report, setReport] = useState<ReportTarget | null>(null);

  const load = useCallback(async () => {
    setError(false);
    const { data, error } = await supabase
      .from("comments")
      .select("*, author:profiles!comments_author_id_fkey(id, username, display_name, avatar_url, is_verified, account_type)")
      .eq("post_id", postId)
      .order("created_at", { ascending: true })
      .limit(300);
    if (error) return setError(true);
    const rows = (data ?? []).map((row) => ({
      ...row,
      author: profileOrFormerMember(row.author, row.author_id),
    })) as Comment[];
    const ids = rows.map((r) => r.id);
    const { data: mine } = ids.length ? await supabase.from("reactions").select("comment_id").eq("user_id", me.id).in("comment_id", ids) : { data: [] as { comment_id: string }[] };
    const liked = new Set((mine ?? []).map((m) => m.comment_id));
    setComments(rows.map((r) => ({ ...r, liked: liked.has(r.id) })));
  }, [supabase, postId, me.id]);

  useEffect(() => { load(); }, [load]);

  const tree = useMemo(() => buildTree(comments ?? []), [comments]);

  async function send() {
    const body = text.trim();
    if (!body) return;
    setBusy(true);
    const { data, error } = await supabase
      .from("comments")
      .insert({ post_id: postId, author_id: me.id, parent_id: replyTo?.id ?? null, body })
      .select("*, author:profiles!comments_author_id_fkey(id, username, display_name, avatar_url, is_verified, account_type)")
      .single();
    setBusy(false);
    if (error) return toast(errorMessage(error), "error");
    setComments((c) => [...(c ?? []), { ...(data as unknown as Comment), liked: false }]);
    onCountChange?.(1);
    setText("");
    setReplyTo(null);
  }

  async function toggleLike(c: Comment) {
    setComments((list) => list?.map((x) => (x.id === c.id ? { ...x, liked: !x.liked, like_count: x.like_count + (x.liked ? -1 : 1) } : x)) ?? null);
    const { error } = c.liked
      ? await supabase.from("reactions").delete().eq("user_id", me.id).eq("comment_id", c.id)
      : await supabase.from("reactions").insert({ user_id: me.id, comment_id: c.id, kind: "like" });
    if (error) {
      toast(errorMessage(error), "error");
      load();
    }
  }

  async function remove(c: Comment) {
    const { error } = await supabase.from("comments").delete().eq("id", c.id);
    if (error) return toast(errorMessage(error), "error");
    // Deleting a comment removes its replies too.
    const removed = new Set<string>([c.id]);
    let grew = true;
    while (grew) {
      grew = false;
      comments?.forEach((x) => {
        if (x.parent_id && removed.has(x.parent_id) && !removed.has(x.id)) {
          removed.add(x.id);
          grew = true;
        }
      });
    }
    setComments((list) => list?.filter((x) => !removed.has(x.id)) ?? null);
    onCountChange?.(-removed.size);
  }

  function renderNode(n: Node, depth: number) {
    const authorName = n.author.display_name || "Former member";
    return (
      <li key={n.id} className="relative">
        <div className="flex gap-2.5">
          {n.author.username ? (
            <Link href={`/profile/${n.author.username}`} className="shrink-0"><Avatar size="sm" src={n.author.avatar_url} name={authorName} /></Link>
          ) : (
            <Avatar size="sm" src={n.author.avatar_url} name={authorName} />
          )}
          <div className="min-w-0 flex-1">
            <div className="rounded-2xl bg-muted px-3.5 py-2">
              <div className="flex flex-wrap items-baseline gap-x-2">
                {n.author.username
                  ? <Link href={`/profile/${n.author.username}`} className="flex items-center gap-1 text-sm font-semibold hover:underline">{authorName}{n.author.is_verified && <VerifiedBadge className="size-3.5" />}</Link>
                  : <span className="flex items-center gap-1 text-sm font-semibold">{authorName}</span>}
                <span className="text-xs text-muted-foreground">{timeAgo(n.created_at)}</span>
              </div>
              <RichText text={n.body} className="text-sm" />
            </div>
            <div className="mt-1 flex items-center gap-3 px-2 text-xs font-semibold text-muted-foreground">
              <button onClick={() => toggleLike(n)} aria-pressed={!!n.liked} className={cn("inline-flex items-center gap-1 hover:text-foreground", n.liked && "text-danger")}>
                <Heart className={cn("size-3.5", n.liked && "fill-current")} />{n.like_count > 0 ? n.like_count : "Like"}
              </button>
              <button onClick={() => setReplyTo({ id: n.id, name: n.author.display_name })} className="hover:text-foreground">Reply</button>
              {n.author_id === me.id ? (
                <button onClick={() => remove(n)} className="inline-flex items-center gap-1 hover:text-danger"><Trash2 className="size-3.5" />Delete</button>
              ) : (
                <button onClick={() => setReport({ type: "comment", id: n.id, communityId })} className="inline-flex items-center gap-1 hover:text-foreground"><Flag className="size-3.5" />Report</button>
              )}
            </div>
            {n.children.length > 0 && (
              <ul className={cn("mt-2 space-y-3", depth < 3 && "border-l border-border pl-3")}>
                {n.children.map((child) => renderNode(child, depth + 1))}
              </ul>
            )}
          </div>
        </div>
      </li>
    );
  }

  return (
    <div className="border-t border-border px-4 pb-4 pt-3">
      <div className="mb-3 flex items-center gap-2.5">
        <Avatar size="sm" src={me.avatar_url} name={me.display_name} />
        <div className="relative flex-1">
          <Input
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } }}
            placeholder={replyTo ? `Reply to ${replyTo.name}…` : "Write a comment…"}
            maxLength={2000}
            aria-label="Write a comment"
            className="rounded-full bg-muted pr-11"
          />
          <Button size="icon-sm" variant="ghost" className="absolute right-1 top-1 text-primary" aria-label="Send comment" disabled={!text.trim()} loading={busy} onClick={send}><Send /></Button>
        </div>
      </div>
      {replyTo && (
        <p className="-mt-1 mb-3 pl-10 text-xs text-muted-foreground">
          Replying to {replyTo.name} · <button className="font-semibold text-primary" onClick={() => setReplyTo(null)}>Cancel</button>
        </p>
      )}
      {error ? <ErrorState message="Comments could not be loaded." onRetry={load} /> : comments === null ? <ListSkeleton rows={2} /> : tree.length === 0 ? (
        <p className="py-3 text-center text-sm text-muted-foreground">No comments yet. Start the conversation.</p>
      ) : (
        <ul className="space-y-3">{tree.map((n) => renderNode(n, 0))}</ul>
      )}
      <ReportDialog target={report} onClose={() => setReport(null)} />
    </div>
  );
}
