import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import PostsPanel, { type PostRecord } from "../posts-panel";

export default async function HomePage() {
  const supabase = await createClient();
  const { data: claimsData } = await supabase.auth.getClaims();
  if (!claimsData?.claims) redirect("/login");

  const userId = claimsData.claims.sub as string;
  const { data: profile } = await supabase
    .from("profiles")
    .select("display_name,username,account_type,onboarding_completed")
    .eq("id", userId)
    .single();

  if (!profile?.onboarding_completed) redirect("/onboarding");

  const { data: acceptedConnections } = await supabase
    .from("connection_requests")
    .select("requester_id,recipient_id")
    .eq("status", "accepted")
    .or(`requester_id.eq.${userId},recipient_id.eq.${userId}`);

  const [{ count: unreadCount }, { data: isModerator }] = await Promise.all([
    supabase.from("notifications").select("id", { count: "exact", head: true }).eq("user_id", userId).is("read_at", null),
    supabase.rpc("is_conectida_moderator"),
  ]);

  const connectionIds = (acceptedConnections ?? []).map((connection) =>
    connection.requester_id === userId ? connection.recipient_id : connection.requester_id
  );
  const authorIds = [userId, ...connectionIds];

  const [{ data: postData, error: postsError }, { data: authorProfiles }, { data: savedDraft }] = await Promise.all([
    supabase.from("posts").select("id,author_id,body,created_at")
      .in("author_id", authorIds).order("created_at", { ascending: false }).limit(50),
    supabase.from("profiles").select("id,display_name,username").in("id", authorIds),
    supabase.from("post_drafts").select("body").eq("user_id", userId).maybeSingle(),
  ]);

  const authorById = new Map((authorProfiles ?? []).map((author) => [author.id, author]));
  const circle = (authorProfiles ?? []).filter((author) => author.id !== userId && author.username).slice(0, 8);
  const posts: PostRecord[] = (postData ?? []).map((post) => {
    const author = authorById.get(post.author_id);
    return {
      ...post,
      author_name: post.author_id === userId ? "You" : (author?.display_name || author?.username || "Conectida member"),
      author_username: author?.username ?? null,
    };
  });

  const displayName = profile.display_name || profile.username;
  const initials = displayName.slice(0, 1).toUpperCase();

  return (
    <main className="ig-feed-page">
      <section className="ig-feed-column">
        <header className="ig-feed-heading">
          <div>
            <span className="ig-feed-kicker">YOUR CONECTIDA SPACE</span>
            <h1>Home</h1>
          </div>
          <Link href="/search" className="ig-discover-link">Discover people <span aria-hidden="true">↗</span></Link>
        </header>

        <section className="ig-circle-card" aria-label="Your connections">
          <div className="ig-circle-heading"><h2>Your circle</h2><Link href="/connections">See all</Link></div>
          {circle.length ? (
            <div className="ig-circle-list">
              {circle.map((member) => (
                <Link href={`/u/${member.username}`} className="ig-circle-member" key={member.id}>
                  <span className="ig-circle-avatar">{(member.display_name || member.username || "C").slice(0, 1).toUpperCase()}</span>
                  <span>{member.display_name || `@${member.username}`}</span>
                </Link>
              ))}
            </div>
          ) : (
            <div className="ig-circle-empty">
              <span className="ig-circle-avatar">＋</span>
              <p>Your approved connections will show up here.</p>
              <Link href="/search">Find people</Link>
            </div>
          )}
        </section>

        <div className="ig-feed-privacy"><span aria-hidden="true">◉</span> Posts are shared only with your approved connections.</div>
        <PostsPanel posts={posts} currentUserId={userId} loadError={postsError?.message ?? null} initialDraft={savedDraft?.body ?? ""} />
      </section>

      <aside className="ig-feed-aside" aria-label="Your account and community">
        <Link href="/profile" className="ig-account-shortcut">
          <span className="ig-account-avatar">{initials}</span>
          <span><strong>{displayName}</strong><small>@{profile.username}</small></span>
          <span className="ig-aside-action">Profile</span>
        </Link>
        <section className="ig-aside-section">
          <div className="ig-aside-heading"><h2>Make it yours</h2><span>EXPLORE</span></div>
          <Link href="/communities" className="ig-aside-link"><span className="ig-aside-icon">◫</span><span><strong>Communities</strong><small>Join conversations around shared interests</small></span><b>›</b></Link>
          <Link href="/events" className="ig-aside-link"><span className="ig-aside-icon">▦</span><span><strong>Events</strong><small>Find what’s happening across your network</small></span><b>›</b></Link>
          <Link href="/messages" className="ig-aside-link"><span className="ig-aside-icon">✉</span><span><strong>Messages</strong><small>Talk privately with your connections</small></span><b>›</b></Link>
          {isModerator ? <Link href="/moderation" className="ig-aside-link"><span className="ig-aside-icon">⚑</span><span><strong>Moderation</strong><small>Review member reports</small></span><b>›</b></Link> : null}
        </section>
        {unreadCount ? <Link href="/notifications" className="ig-unread-note">{unreadCount} unread {unreadCount === 1 ? "notification" : "notifications"} <span>›</span></Link> : null}
        <p className="ig-feed-footer">About · Privacy · Guidelines · Help<br />© {new Date().getFullYear()} Conectida · AIOWtech</p>
      </aside>
    </main>
  );
}
