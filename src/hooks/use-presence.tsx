"use client";

import * as React from "react";
import { getBrowserClient } from "@/lib/supabase/client";

const PresenceContext = React.createContext<Set<string>>(new Set());

/** Tracks who is online through a Supabase Realtime presence channel. Users who hide their status do not track themselves. */
export function PresenceProvider({ userId, share, children }: { userId: string; share: boolean; children: React.ReactNode }) {
  const [online, setOnline] = React.useState<Set<string>>(new Set());

  React.useEffect(() => {
    const supabase = getBrowserClient();
    const channel = supabase.channel("presence:online", { config: { presence: { key: userId } } });
    channel
      .on("presence", { event: "sync" }, () => setOnline(new Set(Object.keys(channel.presenceState()))))
      .subscribe(async (status) => {
        if (status === "SUBSCRIBED" && share) await channel.track({ at: Date.now() });
      });
    supabase.rpc("touch_last_seen").then(() => {});
    return () => {
      supabase.removeChannel(channel);
    };
  }, [userId, share]);

  return <PresenceContext.Provider value={online}>{children}</PresenceContext.Provider>;
}

export const useOnlineUsers = () => React.useContext(PresenceContext);
