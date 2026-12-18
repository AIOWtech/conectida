"use client";

import * as React from "react";
import { useViewer } from "@/hooks/use-viewer";
import { refreshUnread } from "@/hooks/use-unread";
import { getBrowserClient } from "@/lib/supabase/client";
import type { ConversationSummary } from "@/lib/types";

type Ctx = { conversations: ConversationSummary[] | null; error: boolean; reload: () => Promise<void> };
const MessagesCtx = React.createContext<Ctx>({ conversations: null, error: false, reload: async () => {} });

export function MessagesProvider({ children }: { children: React.ReactNode }) {
  const { me } = useViewer();
  const [conversations, setConversations] = React.useState<ConversationSummary[] | null>(null);
  const [error, setError] = React.useState(false);

  const reload = React.useCallback(async () => {
    const { data, error } = await getBrowserClient().rpc("my_conversations");
    if (error) return setError(true);
    setError(false);
    setConversations((data ?? []) as ConversationSummary[]);
    refreshUnread();
  }, []);

  React.useEffect(() => {
    reload();
    const supabase = getBrowserClient();
    const ch = supabase
      .channel(`conversations:${me.id}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "messages" }, reload)
      .on("postgres_changes", { event: "*", schema: "public", table: "conversation_members", filter: `user_id=eq.${me.id}` }, reload)
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [me.id, reload]);

  return <MessagesCtx.Provider value={{ conversations, error, reload }}>{children}</MessagesCtx.Provider>;
}

export const useConversations = () => React.useContext(MessagesCtx);

export function conversationName(c: ConversationSummary, meId: string) {
  if (c.is_group) return c.title || c.members.filter((m) => m.id !== meId).map((m) => m.display_name.split(" ")[0]).join(", ") || "Group";
  return c.members.find((m) => m.id !== meId)?.display_name ?? "Conversation";
}

export function otherMember(c: ConversationSummary, meId: string) {
  return c.members.find((m) => m.id !== meId) ?? c.members[0];
}
