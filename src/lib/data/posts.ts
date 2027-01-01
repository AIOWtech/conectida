import type { SupabaseClient } from "@supabase/supabase-js";
import type { Post } from "@/lib/types";
import { profileOrFormerMember } from "@/lib/data/people";

const AUTHOR = "id, username, display_name, avatar_url, is_verified, account_type, profession";

export const POST_SELECT = `
  *,
  author:profiles!posts_author_id_fkey(${AUTHOR}),
  community:communities!posts_community_id_fkey(id, slug, name),
  media:post_media(id, url, media_type, position),
  options:poll_options(id, label, position, vote_count),
  original:posts!repost_of(
    id, author_id, community_id, kind, title, body, link_url, reaction_count, comment_count, repost_count, created_at,
    author:profiles!posts_author_id_fkey(${AUTHOR}),
    media:post_media(id, url, media_type, position)
  )
`;

export const PAGE_SIZE = 12;

export type FeedQuery = {
  tab?: "for-you" | "following" | "communities" | "trending";
  communityId?: string;
  authorId?: string;
  savedBy?: string;
  videoOnly?: boolean;
  mediaOnly?: boolean;
  search?: string;
  sort?: "recent" | "top";
  topic?: string;
  discussions?: boolean;
  cursor?: string | null; // created_at cursor (or offset for trending/top)
  offset?: number;
};

/** Normalise nested arrays/objects PostgREST returns, sort media and poll options. */
function normalise(rows: any[]): Post[] {
  return rows.map((r) => {
    const originalRow = Array.isArray(r.original) ? r.original[0] : r.original;
    const original = originalRow && typeof originalRow === "object"
      ? {
          ...originalRow,
          author: profileOrFormerMember(originalRow.author, originalRow.author_id),
          media: (Array.isArray(originalRow.media) ? originalRow.media : [])
            .filter((item: unknown) => item && typeof item === "object")
            .sort((a: any, b: any) => a.position - b.position),
        }
      : null;

    return {
      ...r,
      author: profileOrFormerMember(r.author, r.author_id),
      body: typeof r.body === "string" ? r.body : "",
      media: (Array.isArray(r.media) ? r.media : [])
        .filter((item: unknown) => item && typeof item === "object")
        .sort((a: any, b: any) => a.position - b.position),
      options: (Array.isArray(r.options) ? r.options : [])
        .filter((option: unknown) => option && typeof option === "object")
        .sort((a: any, b: any) => a.position - b.position),
      original,
    };
  }) as Post[];
}

/** Adds the signed-in user's reaction, bookmark, poll vote and follow state to a page of posts. */
export async function hydratePosts(supabase: SupabaseClient, me: string, posts: Post[]): Promise<Post[]> {
  if (posts.length === 0) return posts;
  const ids = posts.map((p) => p.id);
  const authors = [...new Set(posts.map((p) => p.author_id))].filter((id) => id !== me);
  const pollIds = posts.filter((p) => p.kind === "poll").map((p) => p.id);
  const [reactions, saved, follows, votes, reposts] = await Promise.all([
    supabase.from("reactions").select("post_id, kind").eq("user_id", me).in("post_id", ids),
    supabase.from("saved_items").select("item_id").eq("user_id", me).eq("item_type", "post").in("item_id", ids),
    authors.length ? supabase.from("follows").select("following_id").eq("follower_id", me).in("following_id", authors) : Promise.resolve({ data: [] as any[] }),
    pollIds.length ? supabase.from("poll_votes").select("post_id, option_id").eq("user_id", me).in("post_id", pollIds) : Promise.resolve({ data: [] as any[] }),
    supabase.from("posts").select("repost_of").eq("author_id", me).in("repost_of", ids),
  ]);
  const rpSet = new Set((reposts.data ?? []).map((r: any) => r.repost_of));
  const rMap = new Map((reactions.data ?? []).map((r: any) => [r.post_id, r.kind]));
  const sSet = new Set((saved.data ?? []).map((s: any) => s.item_id));
  const fSet = new Set((follows.data ?? []).map((f: any) => f.following_id));
  const vMap = new Map((votes.data ?? []).map((v: any) => [v.post_id, v.option_id]));
  return posts.map((p) => ({
    ...p,
    my_reaction: rMap.get(p.id) ?? null,
    saved: sSet.has(p.id),
    following_author: fSet.has(p.author_id),
    my_vote: vMap.get(p.id) ?? null,
    my_repost: rpSet.has(p.id),
  }));
}

export async function fetchPosts(supabase: SupabaseClient, me: string, q: FeedQuery): Promise<{ posts: Post[]; nextCursor: string | null }> {
  let following: string[] = [];
  let myCommunities: string[] = [];
  let hidden: string[] = [];

  if (q.tab === "following") {
    const { data } = await supabase.from("follows").select("following_id").eq("follower_id", me);
    following = (data ?? []).map((f) => f.following_id);
    following.push(me);
  }
  if (q.tab === "communities") {
    const { data } = await supabase.from("community_members").select("community_id").eq("user_id", me).eq("status", "active");
    myCommunities = (data ?? []).map((m) => m.community_id);
    if (myCommunities.length === 0) return { posts: [], nextCursor: null };
  }
  if (!q.authorId && !q.communityId) {
    // Restricted accounts are muted in broad feeds.
    const { data } = await supabase.from("blocks").select("blocked_id").eq("blocker_id", me).eq("kind", "restrict");
    hidden = (data ?? []).map((b) => b.blocked_id);
  }

  const useOffset = q.tab === "trending" || q.sort === "top" || q.discussions;
  const media = q.videoOnly || q.mediaOnly ? "media:post_media!inner(id, url, media_type, position)" : null;
  const select = media ? POST_SELECT.replace("media:post_media(id, url, media_type, position),\n  options", `${media},\n  options`) : POST_SELECT;

  let query = supabase.from("posts").select(select);

  if (q.tab === "following") query = query.in("author_id", following);
  if (q.tab === "communities") query = query.in("community_id", myCommunities);
  if (q.tab === "for-you" || q.tab === "trending") query = query.is("community_id", null);
  if (q.communityId) query = query.eq("community_id", q.communityId);
  if (q.authorId) query = query.eq("author_id", q.authorId);
  if (q.videoOnly) query = query.eq("media.media_type", "video");
  if (q.mediaOnly) query = query.in("media.media_type", ["image", "video"]);
  if (q.search) query = query.ilike("body", `%${q.search}%`);
  if (q.topic) {
    const { data } = await supabase.from("post_topics").select("post_id").eq("topic", q.topic.toLowerCase()).limit(200);
    const ids = (data ?? []).map((t) => t.post_id);
    if (ids.length === 0) return { posts: [], nextCursor: null };
    query = query.in("id", ids);
  }
  if (q.savedBy) {
    const { data } = await supabase.from("saved_items").select("item_id").eq("user_id", q.savedBy).eq("item_type", "post").order("created_at", { ascending: false }).limit(200);
    const ids = (data ?? []).map((s) => s.item_id);
    if (ids.length === 0) return { posts: [], nextCursor: null };
    query = query.in("id", ids);
  }
  if (hidden.length) query = query.not("author_id", "in", `(${hidden.join(",")})`);
  if (q.tab === "trending") query = query.gte("created_at", new Date(Date.now() - 14 * 86400_000).toISOString());

  if (useOffset) {
    const from = q.offset ?? 0;
    query = (q.discussions ? query.order("comment_count", { ascending: false }) : query.order("engagement", { ascending: false })).order("created_at", { ascending: false }).range(from, from + PAGE_SIZE - 1);
  } else {
    query = query.order("created_at", { ascending: false }).limit(PAGE_SIZE);
    if (q.cursor) query = query.lt("created_at", q.cursor);
  }

  const { data, error } = await query;
  if (error) throw error;
  const rows = normalise((data ?? []) as any[]);
  const posts = await hydratePosts(supabase, me, rows);
  const hasMore = rows.length === PAGE_SIZE;
  const nextCursor = !hasMore ? null : useOffset ? String((q.offset ?? 0) + PAGE_SIZE) : rows[rows.length - 1].created_at;
  return { posts, nextCursor };
}

export async function fetchPostById(supabase: SupabaseClient, me: string, id: string): Promise<Post | null> {
  const { data } = await supabase.from("posts").select(POST_SELECT).eq("id", id).maybeSingle();
  if (!data) return null;
  const [post] = await hydratePosts(supabase, me, normalise([data]));
  return post ?? null;
}
