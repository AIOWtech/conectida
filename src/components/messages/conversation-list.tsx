"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { MessageSquarePlus, Search, Users } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { EmptyState, ErrorState, ListSkeleton } from "@/components/ui/states";
import { conversationName, otherMember, useConversations } from "./messages-context";
import { NewConversationDialog } from "./new-conversation-dialog";
import { OnlineDot } from "./online-dot";
import { useViewer } from "@/hooks/use-viewer";
import { getBrowserClient } from "@/lib/supabase/client";
import { cn, safeSearchTerm, timeAgo } from "@/lib/utils";

function preview(c: { last_message: any }, meId: string) {
  const m = c.last_message;
  if (!m) return "No messages yet";
  const prefix = m.sender_id === meId ? "You: " : "";
  if (m.deleted) return `${prefix}Message deleted`;
  if (m.body) return prefix + m.body;
  return `${prefix}${m.attachment_type === "image" ? "Sent a photo" : "Sent a file"}`;
}

export function ConversationList() {
  const { me } = useViewer();
  const pathname = usePathname();
  const { conversations, error, reload } = useConversations();
  const [q, setQ] = useState("");
  const [creating, setCreating] = useState(false);
  const [hits, setHits] = useState<{ id: string; conversation_id: string; body: string; created_at: string }[]>([]);

  const term = safeSearchTerm(q);
  useEffect(() => {
    if (term.length < 2) { setHits([]); return; }
    const t = setTimeout(async () => {
      const { data } = await getBrowserClient().from("messages").select("id, conversation_id, body, created_at").is("deleted_at", null).ilike("body", `%${term}%`).order("created_at", { ascending: false }).limit(15);
      setHits(data ?? []);
    }, 300);
    return () => clearTimeout(t);
  }, [term]);

  const filtered = useMemo(() => (conversations ?? []).filter((c) => !term || conversationName(c, me.id).toLowerCase().includes(term.toLowerCase())), [conversations, term, me.id]);
  const byId = useMemo(() => new Map((conversations ?? []).map((c) => [c.id, c])), [conversations]);

  return (
    <>
      <div className="flex items-center gap-2 border-b border-border p-3 safe-top">
        <h1 className="flex-1 pl-1 text-lg font-extrabold">Messages</h1>
        <Button size="icon" variant="secondary" onClick={() => setCreating(true)} aria-label="New message"><MessageSquarePlus className="size-5" /></Button>
      </div>
      <div className="p-3 pb-2">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <input value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search messages and people" placeholder="Search conversations and messages" className="h-9 w-full rounded-full bg-muted pl-9 pr-3 text-sm focus-visible:bg-surface" />
        </div>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto">
        {error ? <ErrorState onRetry={reload} /> : !conversations ? <div className="p-4"><ListSkeleton rows={6} /></div> : (
          <>
            {filtered.length === 0 && hits.length === 0 ? (
              <EmptyState icon={<MessageSquarePlus />} title={term ? "No matches" : "No conversations yet"} description={term ? "Try a different name or word." : "Start a conversation with someone you follow or a connection."} action={!term ? <Button onClick={() => setCreating(true)}>New message</Button> : undefined} />
            ) : (
              <ul>
                {filtered.map((c) => {
                  const other = otherMember(c, me.id);
                  const active = pathname === `/messages/${c.id}`;
                  return (
                    <li key={c.id}>
                      <Link href={`/messages/${c.id}`} aria-current={active ? "page" : undefined} className={cn("flex items-center gap-3 px-3 py-3 transition-colors hover:bg-muted/60", active && "bg-primary/10")}>
                        <span className="relative shrink-0">
                          {c.is_group ? <span className="flex size-12 items-center justify-center rounded-full bg-primary/10 text-primary"><Users className="size-5" /></span> : <Avatar src={other?.avatar_url} name={other?.display_name ?? "?"} size="lg" className="size-12" />}
                          {!c.is_group && other && <OnlineDot userId={other.id} />}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="flex items-baseline justify-between gap-2"><span className={cn("truncate text-sm", c.unread ? "font-extrabold" : "font-semibold")}>{conversationName(c, me.id)}</span><span className="shrink-0 text-xs text-muted-foreground">{timeAgo(c.last_message?.created_at ?? c.last_message_at)}</span></span>
                          <span className="flex items-center justify-between gap-2"><span className={cn("truncate text-sm", c.unread ? "font-semibold text-foreground" : "text-muted-foreground")}>{preview(c, me.id)}</span>{c.unread > 0 && !c.muted && <span className="inline-flex min-w-5 shrink-0 items-center justify-center rounded-full bg-accent px-1.5 text-[11px] font-bold leading-5 text-accent-foreground">{c.unread}</span>}</span>
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
            {hits.length > 0 && (
              <div className="border-t border-border pt-2">
                <h2 className="px-4 py-1 text-xs font-bold uppercase tracking-wide text-muted-foreground">Messages</h2>
                {hits.map((h) => {
                  const c = byId.get(h.conversation_id);
                  return c ? (
                    <Link key={h.id} href={`/messages/${h.conversation_id}`} className="block px-4 py-2 hover:bg-muted/60">
                      <span className="block truncate text-sm font-semibold">{conversationName(c, me.id)}</span>
                      <span className="block truncate text-sm text-muted-foreground">{h.body}</span>
                    </Link>
                  ) : null;
                })}
              </div>
            )}
          </>
        )}
      </div>
      {creating && <NewConversationDialog onClose={() => setCreating(false)} />}
    </>
  );
}
