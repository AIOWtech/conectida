import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import ConnectionsPanel from "./connections-panel";
import type { ConnectionPerson, ConnectionRow } from "./types";

export default async function ConnectionsPage() {
  const supabase = await createClient();
  const { data: claimsData } = await supabase.auth.getClaims();
  if (!claimsData?.claims) redirect("/login");

  const userId = claimsData.claims.sub as string;
  const { data: profile } = await supabase
    .from("profiles").select("display_name,username,onboarding_completed")
    .eq("id", userId).single();
  if (!profile?.onboarding_completed) redirect("/onboarding");

  const { data: rows, error } = await supabase
    .from("connection_requests")
    .select("id,requester_id,recipient_id,recipient_username,status,created_at")
    .or(`requester_id.eq.${userId},recipient_id.eq.${userId}`)
    .order("created_at", { ascending: false });

  const requests = (rows ?? []) as ConnectionRow[];
  const incoming = requests.filter((row) => row.recipient_id === userId && row.status === "pending");
  const outgoing = requests.filter((row) => row.requester_id === userId && row.status === "pending");
  const accepted = requests.filter((row) => row.status === "accepted");
  const profileIds = [...new Set([
    ...incoming.map((row) => row.requester_id),
    ...accepted.map((row) => row.requester_id === userId ? row.recipient_id : row.requester_id),
  ])];

  let people: ConnectionPerson[] = [];
  if (profileIds.length) {
    const { data } = await supabase.from("profiles")
      .select("id,username,display_name,avatar_url").in("id", profileIds);
    people = (data ?? []) as ConnectionPerson[];
  }

  return (
    <main className="social-app-shell">
      <header className="social-topbar">
        <Link href="/home" className="social-brand" aria-label="Conectida home">
          <span className="social-brand-mark"><i /><i /><i /><i /></span>
          <span>conectida<span className="brand-period">.</span></span>
        </Link>
        <div className="social-top-actions">
          <Link href="/home" className="connections-back-link">Back to home</Link>
          <form action="/auth/signout" method="post">
            <button className="social-signout" type="submit">Sign out</button>
          </form>
        </div>
      </header>
      <div className="connections-page">
        <div className="connections-page-heading">
          <div className="feed-eyebrow">YOUR CONECTIDA NETWORK</div>
          <h1>Connections</h1>
          <p>Build your network one approved connection at a time.</p>
        </div>
        <ConnectionsPanel
          currentUserId={userId}
          incoming={incoming}
          outgoing={outgoing}
          accepted={accepted}
          people={people}
          loadError={error?.message ?? null}
        />
        <footer className="social-footer connections-footer">
          <span>About</span><span>Privacy</span><span>Guidelines</span><span>Help</span>
          <p>© {new Date().getFullYear()} Conectida · AIOWtech</p>
        </footer>
      </div>
      <nav className="mobile-social-nav" aria-label="Mobile navigation">
        <Link href="/home"><span>⌂</span>Home</Link>
        <Link href="/connections" className="mobile-nav-active"><span>♧</span>Connections</Link>
        <span><span>✚</span>Create <span className="production-tag production-tag-small">Under production</span></span>
        <span><span>♧</span>Alerts <span className="production-tag production-tag-small">Under production</span></span>
        <span><span>◉</span>Profile <span className="production-tag production-tag-small">Under production</span></span>
      </nav>
    </main>
  );
}
