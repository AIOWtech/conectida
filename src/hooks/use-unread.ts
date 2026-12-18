"use client";

import { useCallback, useEffect, useState } from "react";
import { getBrowserClient } from "@/lib/supabase/client";

export const UNREAD_EVENT = "conectida:unread-refresh";
export const refreshUnread = () => typeof window !== "undefined" && window.dispatchEvent(new Event(UNREAD_EVENT));

export function useUnread(userId: string) {
  const [counts, setCounts] = useState({ notifications: 0, messages: 0 });

  const load = useCallback(async () => {
    const supabase = getBrowserClient();
    const [n, m] = await Promise.all([
      supabase.from("notifications").select("id", { count: "exact", head: true }).eq("user_id", userId).is("read_at", null),
      supabase.rpc("unread_message_count"),
    ]);
    setCounts({ notifications: n.count ?? 0, messages: typeof m.data === "number" ? m.data : Number(m.data ?? 0) });
  }, [userId]);

  useEffect(() => {
    load();
    const supabase = getBrowserClient();
    const channel = supabase
      .channel(`unread:${userId}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "notifications", filter: `user_id=eq.${userId}` }, load)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "messages" }, load)
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "conversation_members", filter: `user_id=eq.${userId}` }, load)
      .subscribe();
    window.addEventListener(UNREAD_EVENT, load);
    return () => {
      window.removeEventListener(UNREAD_EVENT, load);
      supabase.removeChannel(channel);
    };
  }, [userId, load]);

  return counts;
}
