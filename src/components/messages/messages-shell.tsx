"use client";

import { usePathname } from "next/navigation";
import { MessagesProvider } from "./messages-context";
import { ConversationList } from "./conversation-list";
import { cn } from "@/lib/utils";

export function MessagesShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const inChat = /^\/messages\/[^/]+/.test(pathname);
  return (
    <MessagesProvider>
      <div className="mx-auto flex h-[calc(100dvh-3.5rem-4rem)] w-full max-w-[1100px] lg:h-[calc(100dvh-4rem)] lg:p-4 lg:pl-2">
        <div className={cn("flex min-w-0 flex-1 overflow-hidden bg-surface lg:rounded-2xl lg:border lg:border-border lg:shadow-card", inChat && "h-dvh fixed inset-0 z-50 lg:static lg:h-auto")}>
          <aside className={cn("w-full shrink-0 flex-col border-border lg:flex lg:w-80 lg:border-r", inChat ? "hidden" : "flex")}><ConversationList /></aside>
          <section className={cn("min-w-0 flex-1 flex-col lg:flex", inChat ? "flex" : "hidden")}>{children}</section>
        </div>
      </div>
    </MessagesProvider>
  );
}
