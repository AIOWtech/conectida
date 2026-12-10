"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import Link from "next/link";
import type { ConnectionPerson, ConnectionRow } from "./types";

type Props = {
  currentUserId: string;
  incoming: ConnectionRow[];
  outgoing: ConnectionRow[];
  accepted: ConnectionRow[];
  people: ConnectionPerson[];
  loadError?: string | null;
};

export default function ConnectionsPanel({ currentUserId, incoming, outgoing, accepted, people, loadError }: Props) {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [busy, setBusy] = useState(false);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  const [noticeError, setNoticeError] = useState(false);
  const personById = new Map(people.map((person) => [person.id, person]));

  async function sendRequest(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setNotice("");
    setNoticeError(false);
    const cleanUsername = username.trim().replace(/^@/, "").toLowerCase();
    if (!/^[a-z0-9_]{3,24}$/.test(cleanUsername)) {
      setNotice("Enter a username using 3–24 letters, numbers or underscores.");
      setNoticeError(true);
      return;
    }
    setBusy(true);
    try {
      const supabase = createClient();
      const { data } = await supabase.auth.getUser();
      if (!data.user || data.user.id !== currentUserId) throw new Error("Your session expired. Sign in again.");
      const { error } = await supabase.rpc("request_connection_by_username", { target_username: cleanUsername });
      if (error) throw error;
      setUsername("");
      setNotice("If that username belongs to an eligible member, your request has been sent. You’ll see it here while it’s pending.");
      router.refresh();
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "The request could not be sent. Try again.");
      setNoticeError(true);
    } finally {
      setBusy(false);
    }
  }

  async function respond(requestId: string, decision: "accept" | "decline") {
    setNotice("");
    setNoticeError(false);
    setActiveId(requestId);
    try {
      const supabase = createClient();
      const { error } = await supabase.rpc("respond_to_connection_request", { request_id: requestId, decision });
      if (error) throw error;
      setNotice(decision === "accept" ? "Connection approved. You can now see one another’s posts." : "Request declined.");
      router.refresh();
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "That request could not be updated.");
      setNoticeError(true);
    } finally {
      setActiveId(null);
    }
  }

  async function cancel(requestId: string) {
    setNotice("");
    setNoticeError(false);
    setActiveId(requestId);
    try {
      const supabase = createClient();
      const { error } = await supabase.rpc("cancel_connection_request", { request_id: requestId });
      if (error) throw error;
      setNotice("Connection request cancelled.");
      router.refresh();
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "That request could not be cancelled.");
      setNoticeError(true);
    } finally {
      setActiveId(null);
    }
  }

  function personName(person: ConnectionPerson | undefined) {
    return person?.display_name || (person?.username ? `@${person.username}` : "Conectida member");
  }

  return (
    <div className="connections-content">
      <section className="connection-request-box">
        <div className="connection-section-kicker">ADD TO YOUR NETWORK</div>
        <h2>Connect by username</h2>
        <p>Enter someone’s exact Conectida username. There’s no public people directory, and sending a request does not reveal private posts.</p>
        <form className="connection-search-form" onSubmit={sendRequest}>
          <span aria-hidden="true">@</span>
          <input value={username} onChange={(event) => setUsername(event.target.value)} placeholder="Enter exact username" maxLength={25} autoComplete="off" />
          <button type="submit" disabled={busy || !username.trim()}>{busy ? "Sending…" : "Send request"}</button>
        </form>
        <p className="connection-privacy-hint">Requests must be approved before either person can see private posts.</p>
      </section>

      {(notice || loadError) && <p className={noticeError || loadError ? "connection-feedback connection-feedback-error" : "connection-feedback"} role="status">{notice || loadError}</p>}

      <div className="connection-columns">
        <section className="connection-list-card">
          <div className="connection-list-heading"><div><h2>Requests for you</h2><p>Choose who can join your network.</p></div><span>{incoming.length}</span></div>
          {incoming.length === 0 ? (
            <div className="connection-empty">No incoming requests right now.</div>
          ) : incoming.map((request) => {
            const person = personById.get(request.requester_id);
            return (
              <article className="connection-person-row" key={request.id}>
                <span className="connection-avatar">{personName(person).slice(0, 1).toUpperCase()}</span>
                <div className="connection-person-copy"><strong>{person?.username ? <Link href={`/u/${person.username}`} style={{color:"inherit",textDecoration:"none"}}>{personName(person)}</Link> : personName(person)}</strong><small>@{person?.username ?? "member"} · Wants to connect</small></div>
                <div className="connection-actions">
                  <button type="button" onClick={() => respond(request.id, "accept")} disabled={activeId === request.id}>{activeId === request.id ? "…" : "Accept"}</button>
                  <button type="button" className="connection-decline" onClick={() => respond(request.id, "decline")} disabled={activeId === request.id}>Decline</button>
                </div>
              </article>
            );
          })}
        </section>

        <section className="connection-list-card">
          <div className="connection-list-heading"><div><h2>Sent requests</h2><p>Waiting for approval.</p></div><span>{outgoing.length}</span></div>
          {outgoing.length === 0 ? (
            <div className="connection-empty">You have no pending sent requests.</div>
          ) : outgoing.map((request) => (
            <article className="connection-person-row" key={request.id}>
              <span className="connection-avatar connection-avatar-muted">@</span>
              <div className="connection-person-copy"><strong>@{request.recipient_username}</strong><small>Request pending</small></div>
              <button type="button" className="connection-cancel" onClick={() => cancel(request.id)} disabled={activeId === request.id}>{activeId === request.id ? "…" : "Cancel"}</button>
            </article>
          ))}
        </section>
      </div>

      <section className="connection-list-card accepted-connections-card">
        <div className="connection-list-heading"><div><h2>Your connections</h2><p>People you have mutually approved.</p></div><span>{accepted.length}</span></div>
        {accepted.length === 0 ? (
          <div className="connection-empty">Your network starts with one approved connection. When someone accepts your request—or you accept theirs—they’ll appear here.</div>
        ) : (
          <div className="accepted-connections-grid">
            {accepted.map((request) => {
              const personId = request.requester_id === currentUserId ? request.recipient_id : request.requester_id;
              const person = personById.get(personId);
              return (
                <article className="accepted-person-card" key={request.id}>
                  <span className="connection-avatar">{personName(person).slice(0, 1).toUpperCase()}</span>
                  <strong>{person?.username ? <Link href={`/u/${person.username}`} style={{color:"inherit",textDecoration:"none"}}>{personName(person)}</Link> : personName(person)}</strong>
                  <small>@{person?.username ?? "member"}</small>
                  <span className="connected-label">Connected</span>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
