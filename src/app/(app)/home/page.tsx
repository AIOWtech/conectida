import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import PostsPanel, { type PostRecord } from "../posts-panel";

function UnderProduction({ compact = false }: { compact?: boolean }) {
  return <span className={compact ? "production-tag production-tag-small" : "production-tag"}>Under production</span>;
}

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
    <main className="social-app-shell">
      <header className="social-topbar">
        <Link href="/home" className="social-brand" aria-label="Conectida home">
          <span className="social-brand-mark"><i /><i /><i /><i /></span>
          <span>conectida<span className="brand-period">.</span></span>
        </Link>
        <div className="social-search-wrap">
          <span aria-hidden="true">⌕</span>
          <Link href="/search" className="social-search-link">Search by exact username</Link>
        </div>
        <div className="social-top-actions">
          <span className="top-production-note">Some features are still being built</span>
          <form action="/auth/signout" method="post">
            <button className="social-signout" type="submit">Sign out</button>
          </form>
        </div>
      </header>

      <div className="social-layout">
        <aside className="social-left-rail" aria-label="Main navigation">
          <div className="rail-section-label">YOUR NETWORK</div>
          <Link href="/home" className="rail-link rail-link-active"><span>⌂</span> Home</Link>
          <Link href="/connections" className="rail-link"><span>♧</span> Connections</Link>
          <Link href="/search" className="rail-link"><span>⌕</span> Find a member</Link>
          <Link href="/saved" className="rail-link"><span>☆</span> Saved posts</Link>
          <Link href="/messages" className="rail-link"><span>✉</span> Messages</Link>
          <Link href="/profile" className="rail-link"><span>◉</span> My profile</Link>
          <div className="rail-link rail-link-muted"><span>◎</span> Explore <UnderProduction compact /></div>
          <Link href="/communities" className="rail-link"><span>▤</span> Communities</Link>
          <Link href="/events" className="rail-link"><span>◷</span> Events</Link>
          <Link href="/notifications" className="rail-link"><span>♧</span> Notifications {unreadCount ? <span className="account-type-pill">{unreadCount}</span> : null}</Link>
          {isModerator ? <Link href="/moderation" className="rail-link"><span>⚑</span> Moderation</Link> : null}

          <div className="rail-divider" />
          <div className="rail-section-label">FIELDS <UnderProduction compact /></div>
          <div className="rail-space"><span className="space-icon space-violet">⌘</span><span>Technology</span></div>
          <div className="rail-space"><span className="space-icon space-blue">✳</span><span>Science</span></div>
          <div className="rail-space"><span className="space-icon space-orange">✺</span><span>Creative arts</span></div>
          <div className="rail-space"><span className="space-icon space-green">↗</span><span>Business</span></div>
          <p className="rail-footnote">Your interests shape the communities you’ll be able to explore.</p>

          <div className="rail-account">
            <span className="account-avatar">{initials}</span>
            <Link href="/profile" className="rail-account-copy" style={{textDecoration:"none"}}><strong>{displayName}</strong><small>@{profile.username}</small></Link>
            <span className="account-menu">···</span>
          </div>
        </aside>

        <section className="social-main-column">
          <div className="feed-heading">
            <div>
              <div className="feed-eyebrow">YOUR CONECTIDA SPACE</div>
              <h1>Your home</h1>
              <p>A space for your ideas, interests and connections.</p>
            </div>
            <span className="private-indicator"><span /> Private space</span>
          </div>

          <div className="feed-tabs" aria-label="Feed views">
            <span className="feed-tab feed-tab-active">Connections feed</span>
            <span className="feed-tab feed-tab-disabled">Discover <UnderProduction compact /></span>
          </div>

          <div className="feed-notice">
            <span className="notice-icon">✦</span>
            <div><strong>Your network, with your permission.</strong><p>Real posts from you and accepted connections appear here. A pending request never unlocks private posts.</p></div>
          </div>

          <PostsPanel posts={posts} currentUserId={userId} loadError={postsError?.message ?? null} initialDraft={savedDraft?.body ?? ""} />
        </section>

        <aside className="social-right-rail" aria-label="Conectida updates">
          <section className="right-card welcome-card">
            <div className="welcome-card-art"><span>✳</span><i /><i /><i /></div>
            <div className="welcome-card-body">
              <div className="right-card-kicker">WELCOME TO CONECTIDA</div>
              <h2>One world.<br />Many perspectives.</h2>
              <p>Bring every side of your curiosity into one connected space.</p>
            </div>
          </section>

          <section className="right-card">
            <div className="right-card-heading"><h3>Explore communities</h3><Link href="/communities" className="social-search-link">Open</Link></div>
            <p className="right-card-description">Find conversations around the things you care about.</p>
            <div className="coming-list">
              <div><span className="coming-icon coming-purple">⌘</span><span><strong>Technology</strong><small>Community space</small></span></div>
              <div><span className="coming-icon coming-blue">✳</span><span><strong>Science</strong><small>Community space</small></span></div>
              <div><span className="coming-icon coming-orange">✺</span><span><strong>Creative arts</strong><small>Community space</small></span></div>
            </div>
          </section>

          <section className="right-card crossconnect-card">
            <div className="right-card-heading"><h3>CrossConnect</h3><UnderProduction compact /></div>
            <div className="crossconnect-symbol">✳</div>
            <p>Discover people whose skills and interests complement yours — even across different fields.</p>
          </section>

          <section className="right-card account-card">
            <div className="right-card-heading"><h3>Your account</h3><span className="account-type-pill">{profile.account_type}</span></div>
            <Link href="/profile" className="account-card-user" style={{textDecoration:"none"}}><span className="account-avatar">{initials}</span><span><strong>{displayName}</strong><small>@{profile.username}</small></span></Link>
            <div className="account-private-note">Your profile and posts are private by default. Only connections you approve can view your posts.</div>
          </section>

          <footer className="social-footer">
            <span>About</span><span>Privacy</span><span>Guidelines</span><span>Help</span>
            <p>© {new Date().getFullYear()} Conectida · AIOWtech</p>
          </footer>
        </aside>
      </div>

      <nav className="mobile-social-nav" aria-label="Mobile navigation">
        <Link href="/home" className="mobile-nav-active"><span>⌂</span>Home</Link>
        <Link href="/connections"><span>♧</span>Connections</Link>
        <Link href="/search"><span>⌕</span>Find</Link>
        <span><span>✚</span>Create <UnderProduction compact /></span>
        <Link href="/notifications"><span>♧</span>Alerts{unreadCount ? <small> · {unreadCount}</small> : null}</Link>
        <Link href="/profile"><span>◉</span>Profile</Link>
      </nav>
    </main>
  );
}
