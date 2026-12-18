"use client";

import { useCallback, useEffect, useState } from "react";
import { Crown, MoreHorizontal, Shield } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { EmptyState, ErrorState, ListSkeleton } from "@/components/ui/states";
import { useToast } from "@/components/ui/toast";
import { PersonRow } from "@/components/social/person-row";
import { useViewer } from "@/hooks/use-viewer";
import { PERSON_COLUMNS } from "@/lib/data/people";
import { getBrowserClient } from "@/lib/supabase/client";
import { errorMessage } from "@/lib/utils";
import type { PersonLite } from "@/lib/types";

type Member = { user_id: string; role: "owner" | "admin" | "moderator" | "member"; person: PersonLite };
const ROLE_LABEL = { owner: "Owner", admin: "Admin", moderator: "Moderator", member: "" } as const;

export function MemberDirectory({ communityId, myRole }: { communityId: string; myRole: Member["role"] | null }) {
  const { me } = useViewer();
  const { toast } = useToast();
  const [members, setMembers] = useState<Member[] | null>(null);
  const [error, setError] = useState(false);
  const isAdmin = myRole === "owner" || myRole === "admin";

  const load = useCallback(async () => {
    const { data, error } = await getBrowserClient()
      .from("community_members")
      .select(`user_id, role, person:profiles!community_members_user_id_fkey(${PERSON_COLUMNS})`)
      .eq("community_id", communityId)
      .eq("status", "active")
      .order("joined_at")
      .limit(200);
    if (error) return setError(true);
    setMembers((data ?? []) as unknown as Member[]);
  }, [communityId]);
  useEffect(() => { load(); }, [load]);

  async function setRole(m: Member, role: Member["role"]) {
    const { error } = await getBrowserClient().from("community_members").update({ role }).eq("community_id", communityId).eq("user_id", m.user_id);
    if (error) return toast(errorMessage(error), "error");
    toast("Role updated");
    load();
  }
  async function remove(m: Member, ban: boolean) {
    if (!window.confirm(ban ? "Ban this member from the community?" : "Remove this member?")) return;
    const supabase = getBrowserClient();
    const { error } = ban
      ? await supabase.from("community_members").update({ status: "banned" }).eq("community_id", communityId).eq("user_id", m.user_id)
      : await supabase.from("community_members").delete().eq("community_id", communityId).eq("user_id", m.user_id);
    if (error) return toast(errorMessage(error), "error");
    toast(ban ? "Member banned" : "Member removed");
    load();
  }

  if (error) return <div className="card"><ErrorState onRetry={load} /></div>;
  if (!members) return <div className="card p-4"><ListSkeleton rows={5} /></div>;
  if (!members.length) return <div className="card"><EmptyState title="No members yet" /></div>;

  return (
    <div className="card space-y-3 p-4">
      {members.map((m) => {
        const manageable = myRole && m.user_id !== me.id && m.role !== "owner" && (isAdmin || (myRole === "moderator" && m.role === "member"));
        return (
          <PersonRow key={m.user_id} person={m.person} subtitle={ROLE_LABEL[m.role] ? <span className="inline-flex items-center gap-1 font-semibold text-primary">{m.role === "owner" ? <Crown className="size-3" /> : <Shield className="size-3" />}{ROLE_LABEL[m.role]}</span> : undefined}
            action={manageable ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild><Button variant="ghost" size="icon-sm" aria-label={`Manage ${m.person.display_name}`}><MoreHorizontal /></Button></DropdownMenuTrigger>
                <DropdownMenuContent>
                  {isAdmin && m.role !== "admin" && <DropdownMenuItem onSelect={() => setRole(m, "admin")}>Make admin</DropdownMenuItem>}
                  {isAdmin && m.role !== "moderator" && <DropdownMenuItem onSelect={() => setRole(m, "moderator")}>Make moderator</DropdownMenuItem>}
                  {isAdmin && m.role !== "member" && <DropdownMenuItem onSelect={() => setRole(m, "member")}>Make regular member</DropdownMenuItem>}
                  <DropdownMenuItem danger onSelect={() => remove(m, false)}>Remove</DropdownMenuItem>
                  <DropdownMenuItem danger onSelect={() => remove(m, true)}>Ban</DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : undefined} />
        );
      })}
    </div>
  );
}
