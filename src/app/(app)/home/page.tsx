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

  const { data: postData, error: postsError } = await supabase
    .from("posts")
    .select("id,body,created_at")
    .eq("author_id", userId)
    .order("created_at", { ascending: false })
    .limit(30);

  const posts = (postData ?? []) as PostRecord[];

  return (
    <main className="member-shell">
      <header className="app-topbar">
        <Link href="/" className="app-brand"><span className="auth-brand-mark"><i /><i /><i /><i /></span> conectida<span>.</span></Link>
        <form action="/auth/signout" method="post"><button className="app-logout" type="submit">Sign out</button></form>
      </header>
      <section className="member-welcome">
        <div className="auth-kicker">YOUR CONECTIDA SPACE</div>
        <h1>Welcome, {profile.display_name || profile.username}.</h1>
        <p>Your account is ready. Start shaping your space by sharing your first update.</p>
        <div className="member-status"><span /> Profile created · @{profile.username} · {profile.account_type}</div>
        <PostsPanel posts={posts} currentUserId={userId} loadError={postsError?.message ?? null} />
        <div className="member-next">
          <h2>What comes next</h2>
          <p>Following, shared feeds, comments, and reactions are the next parts of Social Core. Your profile and posts remain private while those controls are built.</p>
          <Link href="/onboarding">Review your interests <span>↗</span></Link>
        </div>
      </section>
    </main>
  );
}
