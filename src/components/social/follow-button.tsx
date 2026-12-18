"use client";

import { useState } from "react";
import { UserCheck, UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";
import { useViewer } from "@/hooks/use-viewer";
import { getBrowserClient } from "@/lib/supabase/client";
import { errorMessage } from "@/lib/utils";

export function FollowButton({
  userId,
  initialFollowing,
  size = "sm",
  onChange,
}: {
  userId: string;
  initialFollowing: boolean;
  size?: "sm" | "md";
  onChange?: (following: boolean) => void;
}) {
  const { me } = useViewer();
  const { toast } = useToast();
  const [following, setFollowing] = useState(initialFollowing);
  const [busy, setBusy] = useState(false);
  if (userId === me.id) return null;

  async function toggle() {
    setBusy(true);
    const supabase = getBrowserClient();
    const next = !following;
    const { error } = next
      ? await supabase.from("follows").insert({ follower_id: me.id, following_id: userId })
      : await supabase.from("follows").delete().eq("follower_id", me.id).eq("following_id", userId);
    setBusy(false);
    if (error && error.code !== "23505") return toast(errorMessage(error), "error");
    setFollowing(next);
    onChange?.(next);
  }

  return (
    <Button size={size} variant={following ? "outline" : "primary"} onClick={toggle} loading={busy} aria-pressed={following}>
      {following ? <UserCheck /> : <UserPlus />}
      {following ? "Following" : "Follow"}
    </Button>
  );
}
