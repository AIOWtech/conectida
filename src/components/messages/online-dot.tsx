"use client";

import { useOnlineUsers } from "@/hooks/use-presence";

export function OnlineDot({ userId }: { userId: string }) {
  const online = useOnlineUsers();
  if (!online.has(userId)) return null;
  return <span className="absolute bottom-0 right-0 size-3 rounded-full bg-green-500 ring-2 ring-surface" aria-label="Online" />;
}
