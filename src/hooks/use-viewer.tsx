"use client";

import * as React from "react";
import type { Profile } from "@/lib/types";

export interface Preferences {
  allow_messages_from: "everyone" | "connections" | "nobody";
  allow_connection_requests: boolean;
  show_online_status: boolean;
  notify_reactions: boolean;
  notify_comments: boolean;
  notify_follows: boolean;
  notify_connections: boolean;
  notify_communities: boolean;
  notify_mentions: boolean;
  notify_events: boolean;
}

const ViewerContext = React.createContext<{ me: Profile; prefs: Preferences | null } | null>(null);

export function ViewerProvider({ me, prefs, children }: { me: Profile; prefs: Preferences | null; children: React.ReactNode }) {
  const value = React.useMemo(() => ({ me, prefs }), [me, prefs]);
  return <ViewerContext.Provider value={value}>{children}</ViewerContext.Provider>;
}

export function useViewer() {
  const ctx = React.useContext(ViewerContext);
  if (!ctx) throw new Error("useViewer must be used inside the app shell");
  return ctx;
}
