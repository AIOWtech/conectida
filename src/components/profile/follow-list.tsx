"use client";

import { useEffect, useState } from "react";
import { Dialog, DialogBody, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { EmptyState, ErrorState, ListSkeleton } from "@/components/ui/states";
import { FollowButton } from "@/components/social/follow-button";
import { PersonRow } from "@/components/social/person-row";
import { useViewer } from "@/hooks/use-viewer";
import { followingSet } from "@/lib/data/people";
import { getBrowserClient } from "@/lib/supabase/client";
import type { PersonLite } from "@/lib/types";

export function FollowList({ userId, kind, onClose }: { userId: string; kind: "followers" | "following"; onClose: () => void }) {
  const { me } = useViewer();
  const [people, setPeople] = useState<(PersonLite & { following: boolean })[] | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    (async () => {
      const supabase = getBrowserClient();
      const col = kind === "followers" ? "follower_id" : "following_id";
      const other = kind === "followers" ? "following_id" : "follower_id";
      const { data, error } = await supabase
        .from("follows")
        .select(`person:profiles!follows_${col}_fkey(id, username, display_name, avatar_url, is_verified, account_type, profession)`)
        .eq(other, userId)
        .order("created_at", { ascending: false })
        .limit(100);
      if (error) return setError(true);
      const list = ((data ?? []) as any[]).map((r) => r.person).filter(Boolean) as PersonLite[];
      const set = await followingSet(supabase, me.id, list.map((p) => p.id));
      setPeople(list.map((p) => ({ ...p, following: set.has(p.id) })));
    })();
  }, [userId, kind, me.id]);

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader><DialogTitle>{kind === "followers" ? "Followers" : "Following"}</DialogTitle></DialogHeader>
        <DialogBody className="min-h-48 space-y-3">
          {error ? <ErrorState /> : !people ? <ListSkeleton /> : people.length === 0 ? <EmptyState title={kind === "followers" ? "No followers yet" : "Not following anyone yet"} /> :
            people.map((p) => <PersonRow key={p.id} person={p} action={<FollowButton userId={p.id} initialFollowing={p.following} />} />)}
        </DialogBody>
      </DialogContent>
    </Dialog>
  );
}
