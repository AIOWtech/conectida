"use client";

import { useCallback, useEffect, useState } from "react";
import { Check, UserPlus, Users, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState, ErrorState, ListSkeleton } from "@/components/ui/states";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/components/ui/toast";
import { ConnectButton } from "@/components/social/connect-button";
import { FollowButton } from "@/components/social/follow-button";
import { PersonCard } from "@/components/social/person-card";
import { PersonRow } from "@/components/social/person-row";
import { useViewer } from "@/hooks/use-viewer";
import { followingSet, PERSON_COLUMNS } from "@/lib/data/people";
import { getBrowserClient } from "@/lib/supabase/client";
import { errorMessage } from "@/lib/utils";
import type { PersonLite } from "@/lib/types";

type Req = { id: string; person: PersonLite };

export function ConnectionsView() {
  const { me } = useViewer();
  const { toast } = useToast();
  const [state, setState] = useState<"loading" | "error" | "ready">("loading");
  const [requests, setRequests] = useState<Req[]>([]);
  const [sent, setSent] = useState<Req[]>([]);
  const [connections, setConnections] = useState<(PersonLite & { connId: string })[]>([]);
  const [following, setFollowing] = useState<PersonLite[]>([]);
  const [followers, setFollowers] = useState<(PersonLite & { following: boolean })[]>([]);
  const [suggested, setSuggested] = useState<(PersonLite & { mutual_count: number })[]>([]);

  const load = useCallback(async () => {
    const supabase = getBrowserClient();
    const p = (alias: string, fk: string) => `${alias}:profiles!${fk}(${PERSON_COLUMNS})`;
    try {
      const [conn, fing, fers, sug] = await Promise.all([
        supabase.from("connections").select(`id, status, requester_id, addressee_id, ${p("requester", "connections_requester_id_fkey")}, ${p("addressee", "connections_addressee_id_fkey")}`).or(`requester_id.eq.${me.id},addressee_id.eq.${me.id}`).neq("status", "declined"),
        supabase.from("follows").select(p("person", "follows_following_id_fkey")).eq("follower_id", me.id).limit(100),
        supabase.from("follows").select(p("person", "follows_follower_id_fkey")).eq("following_id", me.id).limit(100),
        supabase.rpc("suggested_people", { lim: 12 }),
      ]);
      if (conn.error || fing.error || fers.error || sug.error) throw new Error();
      const rows = (conn.data ?? []) as any[];
      setRequests(rows.filter((r) => r.status === "pending" && r.addressee_id === me.id).map((r) => ({ id: r.id, person: r.requester })));
      setSent(rows.filter((r) => r.status === "pending" && r.requester_id === me.id).map((r) => ({ id: r.id, person: r.addressee })));
      setConnections(rows.filter((r) => r.status === "accepted").map((r) => ({ ...(r.requester_id === me.id ? r.addressee : r.requester), connId: r.id })));
      setFollowing(((fing.data ?? []) as any[]).map((r) => r.person).filter(Boolean));
      const fl = ((fers.data ?? []) as any[]).map((r) => r.person).filter(Boolean) as PersonLite[];
      const set = await followingSet(supabase, me.id, fl.map((x) => x.id));
      setFollowers(fl.map((x) => ({ ...x, following: set.has(x.id) })));
      setSuggested((sug.data ?? []) as any);
      setState("ready");
    } catch { setState("error"); }
  }, [me.id]);

  useEffect(() => { load(); }, [load]);

  async function respond(r: Req, accept: boolean) {
    const supabase = getBrowserClient();
    const { error } = await supabase.from("connections").update({ status: accept ? "accepted" : "declined", responded_at: new Date().toISOString() }).eq("id", r.id);
    if (error) return toast(errorMessage(error), "error");
    toast(accept ? `You are now connected with ${r.person.display_name}` : "Request declined");
    load();
  }

  if (state === "loading") return <div className="card p-4"><ListSkeleton rows={5} /></div>;
  if (state === "error") return <div className="card"><ErrorState onRetry={load} /></div>;

  return (
    <Tabs defaultValue={requests.length ? "requests" : "discover"}>
      <TabsList className="card rounded-b-none border-b-0 px-1" aria-label="Connection lists">
        <TabsTrigger value="requests">Requests{requests.length ? ` (${requests.length})` : ""}</TabsTrigger>
        <TabsTrigger value="discover">Discover</TabsTrigger>
        <TabsTrigger value="connections">Connections</TabsTrigger>
        <TabsTrigger value="following">Following</TabsTrigger>
        <TabsTrigger value="followers">Followers</TabsTrigger>
      </TabsList>
      <div className="mt-3 space-y-3">
        <TabsContent value="requests" className="space-y-3">
          {requests.length === 0 && sent.length === 0 && <div className="card"><EmptyState icon={<UserPlus />} title="No pending requests" description="Connection requests you send or receive appear here." /></div>}
          {requests.length > 0 && (
            <section className="card space-y-3 p-4" aria-label="Received requests">
              <h2 className="text-sm font-bold">Received</h2>
              {requests.map((r) => (
                <PersonRow key={r.id} person={r.person} action={
                  <div className="flex gap-1.5">
                    <Button size="sm" onClick={() => respond(r, true)}><Check /> Accept</Button>
                    <Button size="sm" variant="outline" onClick={() => respond(r, false)} aria-label={`Decline ${r.person.display_name}`}><X /></Button>
                  </div>} />
              ))}
            </section>
          )}
          {sent.length > 0 && (
            <section className="card space-y-3 p-4" aria-label="Sent requests">
              <h2 className="text-sm font-bold">Sent</h2>
              {sent.map((r) => <PersonRow key={r.id} person={r.person} action={<ConnectButton userId={r.person.id} initial="sent" connectionId={r.id} onChange={() => load()} />} />)}
            </section>
          )}
        </TabsContent>

        <TabsContent value="discover">
          {suggested.length === 0 ? <div className="card"><EmptyState icon={<Users />} title="No suggestions yet" description="Suggestions appear as more people join and you follow others." /></div> : (
            <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
              {suggested.map((p) => (
                <PersonCard key={p.id} person={p} note={p.mutual_count > 0 ? `${p.mutual_count} mutual connection${p.mutual_count > 1 ? "s" : ""}` : undefined}
                  action={<div className="flex gap-1.5"><FollowButton userId={p.id} initialFollowing={false} />{p.account_type !== "organisation" && <ConnectButton userId={p.id} initial="none" />}</div>} />
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="connections">
          {connections.length === 0 ? <div className="card"><EmptyState icon={<Users />} title="No connections yet" description="Send a request from someone's profile to connect." /></div> : (
            <div className="card space-y-3 p-4">{connections.map((p) => <PersonRow key={p.id} person={p} action={<ConnectButton userId={p.id} initial="connected" connectionId={p.connId} onChange={() => load()} />} />)}</div>
          )}
        </TabsContent>

        <TabsContent value="following">
          {following.length === 0 ? <div className="card"><EmptyState icon={<Users />} title="You are not following anyone" description="Follow people to see their posts in your feed." /></div> : (
            <div className="card space-y-3 p-4">{following.map((p) => <PersonRow key={p.id} person={p} action={<FollowButton userId={p.id} initialFollowing />} />)}</div>
          )}
        </TabsContent>

        <TabsContent value="followers">
          {followers.length === 0 ? <div className="card"><EmptyState icon={<Users />} title="No followers yet" description="Share posts and complete your profile to be discovered." /></div> : (
            <div className="card space-y-3 p-4">{followers.map((p) => <PersonRow key={p.id} person={p} action={<FollowButton userId={p.id} initialFollowing={p.following} />} />)}</div>
          )}
        </TabsContent>
      </div>
    </Tabs>
  );
}
