"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";
import { useViewer } from "@/hooks/use-viewer";
import { getBrowserClient } from "@/lib/supabase/client";
import { errorMessage } from "@/lib/utils";

export type Membership = "none" | "member" | "pending";

export function JoinButton({
  communityId,
  isPrivate,
  initial,
  size = "sm",
  onChange,
}: {
  communityId: string;
  isPrivate: boolean;
  initial: Membership;
  size?: "sm" | "md";
  onChange?: (m: Membership) => void;
}) {
  const { me } = useViewer();
  const { toast } = useToast();
  const [state, setState] = useState<Membership>(initial);
  const [busy, setBusy] = useState(false);

  async function click() {
    const supabase = getBrowserClient();
    setBusy(true);
    let error;
    let next: Membership;
    if (state === "none") {
      next = isPrivate ? "pending" : "member";
      ({ error } = await supabase.from("community_members").insert({ community_id: communityId, user_id: me.id, role: "member", status: isPrivate ? "pending" : "active" }));
    } else {
      next = "none";
      ({ error } = await supabase.from("community_members").delete().eq("community_id", communityId).eq("user_id", me.id));
    }
    setBusy(false);
    if (error) return toast(errorMessage(error), "error");
    setState(next);
    onChange?.(next);
    if (next === "pending") toast("Request sent. An admin will review it.");
  }

  return (
    <Button size={size} variant={state === "none" ? "primary" : "outline"} onClick={click} loading={busy}>
      {state === "none" ? (isPrivate ? "Request to join" : "Join") : state === "pending" ? "Requested" : "Joined"}
    </Button>
  );
}
