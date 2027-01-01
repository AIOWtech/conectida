import type { SupabaseClient } from "@supabase/supabase-js";
import type { ConnectionState } from "@/components/social/connect-button";
import type { PersonLite } from "@/lib/types";

export function profileOrFormerMember(profile: PersonLite | null | undefined, id: string): PersonLite {
  return profile && typeof profile.username === "string" && typeof profile.display_name === "string"
    ? profile
    : {
        id,
        username: "",
        display_name: "Former member",
        avatar_url: null,
        is_verified: false,
        account_type: "personal",
      };
}

/** Map of userId -> connection state with the viewer, for a set of users. */
export async function connectionStates(supabase: SupabaseClient, me: string, ids: string[]) {
  const map = new Map<string, { state: ConnectionState; id: string }>();
  if (ids.length === 0) return map;
  const list = ids.join(",");
  const { data } = await supabase
    .from("connections")
    .select("id, requester_id, addressee_id, status")
    .or(`and(requester_id.eq.${me},addressee_id.in.(${list})),and(addressee_id.eq.${me},requester_id.in.(${list}))`);
  (data ?? []).forEach((c: any) => {
    if (c.status === "declined") return;
    const other = c.requester_id === me ? c.addressee_id : c.requester_id;
    const state: ConnectionState = c.status === "accepted" ? "connected" : c.requester_id === me ? "sent" : "received";
    map.set(other, { state, id: c.id });
  });
  return map;
}

export async function followingSet(supabase: SupabaseClient, me: string, ids: string[]) {
  if (ids.length === 0) return new Set<string>();
  const { data } = await supabase.from("follows").select("following_id").eq("follower_id", me).in("following_id", ids);
  return new Set((data ?? []).map((f: any) => f.following_id as string));
}

export const PERSON_COLUMNS = "id, username, display_name, avatar_url, is_verified, account_type, profession";
