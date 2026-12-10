import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export default async function HomePage() {
  const supabase = await createClient();
  const { data: claimsData } = await supabase.auth.getClaims();
  if (!claimsData?.claims) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("display_name,username,account_type,onboarding_completed")
    .eq("id", claimsData.claims.sub)
    .single();

  if (!profile?.onboarding_completed) redirect("/onboarding");

  return (
    <main className="member-shell">
      <header className="app-topbar">
        <Link href="/" className="app-brand"><span className="auth-brand-mark"><i /><i /><i /><i /></span> conectida<span>.</span></Link>
        <form action="/auth/signout" method="post"><button className="app-logout" type="submit">Sign out</button></form>
      </header>
      <section className="member-welcome">
        <div className="auth-kicker">YOUR CONECTIDA SPACE</div>
        <h1>Welcome, {profile.display_name || profile.username}.</h1>
        <p>Your account is set up. We’re building the connected experiences that will bring your interests, communities, and ideas together.</p>
        <div className="member-status"><span /> Profile created · @{profile.username} · {profile.account_type}</div>
        <div className="member-next">
          <h2>Your network is taking shape.</h2>
          <p>Your personalised feed, communities, and CrossConnect discovery will arrive in the next development stages. We’ll keep this space honest rather than fill it with sample activity.</p>
          <Link href="/onboarding">Review your interests <span>↗</span></Link>
        </div>
      </section>
    </main>
  );
}
