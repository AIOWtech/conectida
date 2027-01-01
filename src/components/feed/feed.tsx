"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { EmptyState, ErrorState, PostSkeleton } from "@/components/ui/states";
import { PostCard } from "./post-card";
import { PostCardBoundary } from "./post-card-boundary";
import { useViewer } from "@/hooks/use-viewer";
import { getBrowserClient } from "@/lib/supabase/client";
import { fetchPosts, type FeedQuery } from "@/lib/data/posts";
import type { Post } from "@/lib/types";

export function Feed({
  query,
  empty,
  refreshKey = 0,
}: {
  query: Omit<FeedQuery, "cursor" | "offset">;
  empty?: React.ReactNode;
  /** Increment to reload from the top (e.g. after publishing). */
  refreshKey?: number;
}) {
  const { me } = useViewer();
  const [posts, setPosts] = useState<Post[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState(false);
  const sentinel = useRef<HTMLDivElement>(null);
  const queryKey = JSON.stringify(query);

  const load = useCallback(
    async (more: boolean, from: string | null) => {
      const supabase = getBrowserClient();
      const q = JSON.parse(queryKey) as FeedQuery;
      const offsetMode = q.tab === "trending" || q.sort === "top" || q.discussions;
      try {
        setError(false);
        more ? setLoadingMore(true) : setLoading(true);
        const res = await fetchPosts(supabase, me.id, { ...q, ...(offsetMode ? { offset: from ? Number(from) : 0 } : { cursor: from }) });
        setPosts((prev) => (more ? [...prev, ...res.posts.filter((p) => !prev.some((x) => x.id === p.id))] : res.posts));
        setCursor(res.nextCursor);
      } catch {
        setError(true);
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [queryKey, me.id]
  );

  useEffect(() => {
    setPosts([]);
    setCursor(null);
    load(false, null);
  }, [load, refreshKey]);

  useEffect(() => {
    const el = sentinel.current;
    if (!el || !cursor || loading || loadingMore) return;
    const io = new IntersectionObserver((entries) => entries[0].isIntersecting && load(true, cursor), { rootMargin: "400px" });
    io.observe(el);
    return () => io.disconnect();
  }, [cursor, loading, loadingMore, load]);

  if (loading) return <div className="space-y-3">{[0, 1, 2].map((i) => <PostSkeleton key={i} />)}</div>;
  if (error && posts.length === 0) return <div className="card"><ErrorState onRetry={() => load(false, null)} /></div>;
  if (posts.length === 0) return <div className="card">{empty ?? <EmptyState title="Nothing here yet" description="When there are posts to show, they will appear here." />}</div>;

  return (
    <div className="space-y-3">
      {posts.map((p) => (
        <PostCardBoundary key={p.id}>
          <PostCard post={p} onDeleted={(id) => setPosts((list) => list.filter((x) => x.id !== id))} />
        </PostCardBoundary>
      ))}
      {cursor && <div ref={sentinel} className="h-px" />}
      {loadingMore && <PostSkeleton />}
      {error && <ErrorState message="Could not load more posts." onRetry={() => cursor && load(true, cursor)} />}
      {cursor && !loadingMore && !error && (
        <div className="flex justify-center"><Button variant="outline" onClick={() => load(true, cursor)}>Load more</Button></div>
      )}
    </div>
  );
}
