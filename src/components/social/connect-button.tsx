"use client";

import { useState } from "react";
import { Check, Clock, UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";
import { useViewer } from "@/hooks/use-viewer";
import { getBrowserClient } from "@/lib/supabase/client";
import { errorMessage } from "@/lib/utils";

export type ConnectionState = "none" | "sent" | "received" | "connected";

/** Sends, cancels, accepts or removes a connection with another member. */
export function ConnectButton({ userId, initial, connectionId, size = "sm", onChange }: { userId: string; initial: ConnectionState; connectionId?: string | null; size?: "sm" | "md"; onChange?: (s: ConnectionState) => void }) {
  const { me } = useViewer();
  const { toast } = useToast();
  const [state, setState] = useState<ConnectionState>(initial);
  const [id, setId] = useState<string | null>(connectionId ?? null);
  const [busy, setBusy] = useState(false);
  if (userId === me.id) return null;

  async function click() {
    const supabase = getBrowserClient();
    setBusy(true);
    let error: unknown = null;
    let next: ConnectionState = state;
    if (state === "none") {
      const res = await supabase.from("connections").insert({ requester_id: me.id, addressee_id: userId, status: "pending" }).select("id").single();
      error = res.error;
      if (!res.error) { next = "sent"; setId(res.data.id); }
    } else if (state === "received") {
      const res = id
        ? await supabase.from("connections").update({ status: "accepted", responded_at: new Date().toISOString() }).eq("id", id)
        : await supabase.from("connections").update({ status: "accepted", responded_at: new Date().toISOString() }).eq("requester_id", userId).eq("addressee_id", me.id);
      error = res.error;
      if (!res.error) next = "connected";
    } else {
      if (state === "connected" && !window.confirm("Remove this connection?")) { setBusy(false); return; }
      const res = await supabase.from("connections").delete().or(`and(requester_id.eq.${me.id},addressee_id.eq.${userId}),and(requester_id.eq.${userId},addressee_id.eq.${me.id})`);
      error = res.error;
      if (!res.error) { next = "none"; setId(null); }
    }
    setBusy(false);
    if (error) return toast(errorMessage(error), "error");
    setState(next);
    onChange?.(next);
  }

  const label = { none: "Connect", sent: "Requested", received: "Accept", connected: "Connected" }[state];
  const icon = state === "connected" ? <Check /> : state === "sent" ? <Clock /> : <UserPlus />;
  return (
    <Button size={size} variant={state === "none" || state === "received" ? "primary" : "outline"} onClick={click} loading={busy} aria-label={state === "sent" ? "Cancel connection request" : label}>
      {icon}{label}
    </Button>
  );
}
