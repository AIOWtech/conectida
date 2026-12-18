"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Info, Paperclip, Send, Users, X } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { EmptyState, ErrorState, Spinner } from "@/components/ui/states";
import { useToast } from "@/components/ui/toast";
import { ReportDialog, type ReportTarget } from "@/components/social/report-dialog";
import { MessageBubble, type ReactionMap } from "./message-bubble";
import { ConversationInfoDialog } from "./group-info-dialog";
import { conversationName, otherMember, useConversations } from "./messages-context";
import { OnlineDot } from "./online-dot";
import { useOnlineUsers } from "@/hooks/use-presence";
import { refreshUnread } from "@/hooks/use-unread";
import { useViewer } from "@/hooks/use-viewer";
import { getBrowserClient } from "@/lib/supabase/client";
import { cn, errorMessage, fileExt } from "@/lib/utils";
import type { Message } from "@/lib/types";

const PAGE = 40;
const MAX_ATTACH_MB = 25;

function dayLabel(iso: string) {
  const d = new Date(iso);
  const today = new Date();
  const yesterday = new Date(Date.now() - 86400_000);
  if (d.toDateString() === today.toDateString()) return "Today";
  if (d.toDateString() === yesterday.toDateString()) return "Yesterday";
  return d.toLocaleDateString(undefined, { weekday: "long", month: "short", day: "numeric" });
}

export function ChatPanel({ conversationId }: { conversationId: string }) {
  const { me } = useViewer();
  const { toast } = useToast();
  const online = useOnlineUsers();
  const { conversations, reload } = useConversations();
  const conversation = useMemo(() => conversations?.find((c) => c.id === conversationId) ?? null, [conversations, conversationId]);

  const [messages, setMessages] = useState<Message[]>([]);
  const [reactions, setReactions] = useState<Record<string, ReactionMap>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [text, setText] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [replyTo, setReplyTo] = useState<Message | null>(null);
  const [sending, setSending] = useState(false);
  const [typing, setTyping] = useState<Record<string, number>>({});
  const [readMap, setReadMap] = useState<Record<string, string>>({});
  const [info, setInfo] = useState(false);
  const [report, setReport] = useState<ReportTarget | null>(null);

  const scroller = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const channelRef = useRef<ReturnType<ReturnType<typeof getBrowserClient>["channel"]> | null>(null);
  const lastTyping = useRef(0);
  const stickToBottom = useRef(true);
  const supabase = getBrowserClient();

  const members = conversation?.members ?? [];
  const memberById = useMemo(() => new Map(members.map((m) => [m.id, m])), [members]);

  const markRead = useCallback(async () => {
    await supabase.rpc("mark_conversation_read", { cid: conversationId });
    refreshUnread();
  }, [supabase, conversationId]);

  const loadReactions = useCallback(async (ids: string[]) => {
    if (!ids.length) return;
    const { data } = await supabase.from("message_reactions").select("message_id, user_id, emoji").in("message_id", ids);
    setReactions((prev) => {
      const next = { ...prev };
      ids.forEach((id) => (next[id] = {}));
      (data ?? []).forEach((r) => {
        next[r.message_id] = next[r.message_id] ?? {};
        (next[r.message_id][r.emoji] ??= []).push(r.user_id);
      });
      return next;
    });
  }, [supabase]);

  // Initial load
  useEffect(() => {
    let alive = true;
    (async () => {
      const { data, error } = await supabase.from("messages").select("*").eq("conversation_id", conversationId).order("created_at", { ascending: false }).limit(PAGE);
      if (!alive) return;
      if (error) { setError(true); setLoading(false); return; }
      const list = ((data ?? []) as Message[]).reverse();
      setMessages(list);
      setHasMore((data ?? []).length === PAGE);
      setLoading(false);
      loadReactions(list.map((m) => m.id));
      markRead().then(reload);
    })();
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [conversationId]);

  // Seed read markers from the conversation summary
  useEffect(() => {
    if (!conversation) return;
    setReadMap((prev) => ({ ...Object.fromEntries(conversation.members.map((m) => [m.id, m.last_read_at])), ...prev }));
  }, [conversation?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  // Realtime: messages, reactions, read markers, typing
  useEffect(() => {
    const ch = supabase
      .channel(`chat:${conversationId}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "messages", filter: `conversation_id=eq.${conversationId}` }, (p) => {
        const m = p.new as Message;
        setMessages((l) => (l.some((x) => x.id === m.id) ? l : [...l, m]));
        setTyping((t) => { const { [m.sender_id]: _, ...rest } = t; return rest; });
        if (m.sender_id !== me.id) markRead();
      })
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "messages", filter: `conversation_id=eq.${conversationId}` }, (p) => {
        const m = p.new as Message;
        setMessages((l) => l.map((x) => (x.id === m.id ? { ...x, ...m } : x)));
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "message_reactions" }, (p) => {
        const row = (p.new && "message_id" in p.new ? p.new : p.old) as { message_id?: string };
        if (row.message_id) setMessages((l) => { if (l.some((x) => x.id === row.message_id)) loadReactions([row.message_id!]); return l; });
      })
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "conversation_members", filter: `conversation_id=eq.${conversationId}` }, (p) => {
        const r = p.new as { user_id: string; last_read_at: string };
        setReadMap((m) => ({ ...m, [r.user_id]: r.last_read_at }));
      })
      .on("broadcast", { event: "typing" }, ({ payload }) => {
        if (payload.userId !== me.id) setTyping((t) => ({ ...t, [payload.userId]: Date.now() }));
      })
      .subscribe();
    channelRef.current = ch;
    const tick = setInterval(() => setTyping((t) => Object.fromEntries(Object.entries(t).filter(([, at]) => Date.now() - at < 3500))), 1000);
    return () => { clearInterval(tick); supabase.removeChannel(ch); channelRef.current = null; };
  }, [conversationId, me.id, supabase, markRead, loadReactions]);

  // Keep pinned to the newest message
  useEffect(() => {
    const el = scroller.current;
    if (el && stickToBottom.current) el.scrollTop = el.scrollHeight;
  }, [messages, loading, typing]);

  async function loadEarlier() {
    if (!messages.length) return;
    setLoadingMore(true);
    const el = scroller.current;
    const prevHeight = el?.scrollHeight ?? 0;
    const { data } = await supabase.from("messages").select("*").eq("conversation_id", conversationId).lt("created_at", messages[0].created_at).order("created_at", { ascending: false }).limit(PAGE);
    const older = ((data ?? []) as Message[]).reverse();
    stickToBottom.current = false;
    setMessages((l) => [...older, ...l]);
    setHasMore((data ?? []).length === PAGE);
    loadReactions(older.map((m) => m.id));
    setLoadingMore(false);
    requestAnimationFrame(() => { if (el) el.scrollTop = el.scrollHeight - prevHeight; });
  }

  function announceTyping() {
    const now = Date.now();
    if (now - lastTyping.current < 2000) return;
    lastTyping.current = now;
    channelRef.current?.send({ type: "broadcast", event: "typing", payload: { userId: me.id } });
  }

  function pickFile(f: File | undefined) {
    if (!f) return;
    if (f.size > MAX_ATTACH_MB * 1024 * 1024) return toast(`Files must be under ${MAX_ATTACH_MB} MB.`, "error");
    setFile(f);
  }

  async function send(e?: React.FormEvent) {
    e?.preventDefault();
    const body = text.trim();
    if ((!body && !file) || sending) return;
    setSending(true);
    try {
      let attachment: Partial<Message> = {};
      if (file) {
        const path = `${conversationId}/${crypto.randomUUID()}.${fileExt(file.name)}`;
        const { error: upErr } = await supabase.storage.from("message-attachments").upload(path, file, { contentType: file.type || "application/octet-stream" });
        if (upErr) throw upErr;
        attachment = { attachment_path: path, attachment_type: file.type.startsWith("image/") ? "image" : "file", attachment_name: file.name.slice(0, 120) };
      }
      const { data, error } = await supabase.from("messages").insert({ conversation_id: conversationId, sender_id: me.id, body, reply_to_id: replyTo?.id ?? null, ...attachment }).select("*").single();
      if (error) throw error;
      stickToBottom.current = true;
      setMessages((l) => (l.some((x) => x.id === data.id) ? l : [...l, data as Message]));
      setText(""); setFile(null); setReplyTo(null);
      reload();
    } catch (e) {
      toast(errorMessage(e), "error");
    } finally {
      setSending(false);
    }
  }

  async function react(m: Message, emoji: string) {
    const mine = reactions[m.id]?.[emoji]?.includes(me.id);
    setReactions((r) => {
      const cur = { ...(r[m.id] ?? {}) };
      cur[emoji] = mine ? (cur[emoji] ?? []).filter((u) => u !== me.id) : [...(cur[emoji] ?? []), me.id];
      return { ...r, [m.id]: cur };
    });
    const { error } = mine
      ? await supabase.from("message_reactions").delete().eq("message_id", m.id).eq("user_id", me.id).eq("emoji", emoji)
      : await supabase.from("message_reactions").insert({ message_id: m.id, user_id: me.id, emoji });
    if (error) { toast(errorMessage(error), "error"); loadReactions([m.id]); }
  }

  async function remove(m: Message) {
    if (!window.confirm("Delete this message for everyone?")) return;
    const now = new Date().toISOString();
    const { error } = await supabase.from("messages").update({ deleted_at: now }).eq("id", m.id);
    if (error) return toast(errorMessage(error), "error");
    setMessages((l) => l.map((x) => (x.id === m.id ? { ...x, deleted_at: now } : x)));
  }

  if (conversations && !conversation) {
    return <div className="flex h-full flex-col"><Link href="/messages" className="p-3 lg:hidden" aria-label="Back to messages"><ArrowLeft /></Link><EmptyState title="Conversation not available" description="It may have been deleted, or you are no longer a member." action={<Button asChild><Link href="/messages">Back to messages</Link></Button>} /></div>;
  }

  const other = conversation && !conversation.is_group ? otherMember(conversation, me.id) : null;
  const name = conversation ? conversationName(conversation, me.id) : "";
  const typingNames = Object.keys(typing).map((id) => memberById.get(id)?.display_name.split(" ")[0]).filter(Boolean) as string[];
  const msgMap = new Map(messages.map((m) => [m.id, m]));
  const othersRead = members.filter((m) => m.id !== me.id).map((m) => readMap[m.id] ?? m.last_read_at);
  const lastSeenByOthers = (iso: string) => othersRead.length > 0 && (conversation?.is_group ? othersRead.every((r) => r >= iso) : othersRead[0] >= iso);

  let lastDay = "";
  return (
    <div className="flex h-full min-h-0 flex-col">
      <header className="flex items-center gap-2 border-b border-border px-2 py-2.5 safe-top lg:px-4">
        <Button asChild variant="ghost" size="icon" className="lg:hidden"><Link href="/messages" aria-label="Back to messages"><ArrowLeft className="size-5" /></Link></Button>
        {conversation ? (
          <>
            <span className="relative">
              {conversation.is_group ? <span className="flex size-10 items-center justify-center rounded-full bg-primary/10 text-primary"><Users className="size-5" /></span> : <Avatar src={other?.avatar_url} name={name} />}
              {other && <OnlineDot userId={other.id} />}
            </span>
            <div className="min-w-0 flex-1">
              {other ? <Link href={`/profile/${other.username}`} className="block truncate text-sm font-bold hover:underline">{name}</Link> : <h1 className="truncate text-sm font-bold">{name}</h1>}
              <p className="truncate text-xs text-muted-foreground">
                {conversation.is_group ? `${members.length} members` : online.has(other!.id) ? "Online" : "Offline"}
              </p>
            </div>
            <Button variant="ghost" size="icon" onClick={() => setInfo(true)} aria-label="Conversation details"><Info className="size-5" /></Button>
          </>
        ) : <div className="h-10 flex-1 animate-pulse rounded-xl bg-muted" />}
      </header>

      <div ref={scroller} onScroll={(e) => { const el = e.currentTarget; stickToBottom.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80; }} className="min-h-0 flex-1 space-y-1 overflow-y-auto px-3 py-4 lg:px-5" role="log" aria-live="polite" aria-label="Messages">
        {loading ? <div className="flex justify-center py-10"><Spinner /></div> : error ? <ErrorState message="Could not load this conversation." /> : messages.length === 0 ? (
          <EmptyState title="Say hello" description="No messages yet. Send the first one." />
        ) : (
          <>
            {hasMore && <div className="flex justify-center pb-2"><Button variant="outline" size="sm" onClick={loadEarlier} loading={loadingMore}>Load earlier messages</Button></div>}
            {messages.map((m, i) => {
              const day = dayLabel(m.created_at);
              const header = day !== lastDay ? day : null;
              lastDay = day;
              const prev = messages[i - 1];
              const next = messages[i + 1];
              const mine = m.sender_id === me.id;
              const reply = m.reply_to_id ? msgMap.get(m.reply_to_id) ?? null : null;
              const isLastMine = mine && !messages.slice(i + 1).some((x) => x.sender_id === me.id);
              return (
                <div key={m.id}>
                  {header && <div className="my-3 text-center text-xs font-semibold text-muted-foreground">{header}</div>}
                  <div className={cn(prev?.sender_id === m.sender_id && !header ? "mt-0.5" : "mt-3")}>
                    <MessageBubble
                      message={m}
                      mine={mine}
                      meId={me.id}
                      sender={memberById.get(m.sender_id)}
                      showAvatar={next?.sender_id !== m.sender_id || dayLabel(next.created_at) !== day}
                      showName={!!conversation?.is_group && prev?.sender_id !== m.sender_id}
                      replyTo={reply}
                      replyToName={reply ? (reply.sender_id === me.id ? "You" : memberById.get(reply.sender_id)?.display_name) : undefined}
                      reactions={reactions[m.id] ?? {}}
                      seen={isLastMine ? lastSeenByOthers(m.created_at) : undefined}
                      onReply={() => setReplyTo(m)}
                      onReact={(e) => react(m, e)}
                      onDelete={() => remove(m)}
                      onReport={() => setReport({ type: "message", id: m.id })}
                    />
                  </div>
                </div>
              );
            })}
          </>
        )}
        {typingNames.length > 0 && <p className="pl-9 text-xs italic text-muted-foreground" aria-live="polite">{typingNames.join(", ")} {typingNames.length > 1 ? "are" : "is"} typing…</p>}
      </div>

      <form onSubmit={send} className="border-t border-border p-2.5 safe-bottom lg:p-3">
        {replyTo && (
          <div className="mb-2 flex items-center gap-2 rounded-xl bg-muted px-3 py-2 text-xs">
            <span className="min-w-0 flex-1 truncate"><strong>Replying to {replyTo.sender_id === me.id ? "yourself" : memberById.get(replyTo.sender_id)?.display_name}</strong>: {replyTo.deleted_at ? "Message deleted" : replyTo.body || "Attachment"}</span>
            <button type="button" onClick={() => setReplyTo(null)} aria-label="Cancel reply"><X className="size-4" /></button>
          </div>
        )}
        {file && (
          <div className="mb-2 flex items-center gap-2 rounded-xl bg-muted px-3 py-2 text-xs">
            <Paperclip className="size-4" /><span className="min-w-0 flex-1 truncate">{file.name} · {(file.size / 1024 / 1024).toFixed(1)} MB</span>
            <button type="button" onClick={() => setFile(null)} aria-label="Remove attachment"><X className="size-4" /></button>
          </div>
        )}
        <div className="flex items-end gap-2">
          <input ref={fileRef} type="file" hidden onChange={(e) => { pickFile(e.target.files?.[0]); e.target.value = ""; }} />
          <Button type="button" variant="ghost" size="icon" onClick={() => fileRef.current?.click()} aria-label="Attach a photo or file"><Paperclip className="size-5" /></Button>
          <textarea
            value={text}
            rows={1}
            maxLength={4000}
            aria-label="Message"
            placeholder="Write a message…"
            onChange={(e) => { setText(e.target.value); announceTyping(); e.target.style.height = "auto"; e.target.style.height = Math.min(e.target.scrollHeight, 140) + "px"; }}
            onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !("ontouchstart" in window)) { e.preventDefault(); send(); } }}
            className="max-h-36 min-h-10 flex-1 resize-none rounded-2xl border border-border bg-surface px-3.5 py-2.5 text-sm focus-visible:border-primary"
          />
          <Button type="submit" size="icon" aria-label="Send message" loading={sending} disabled={!text.trim() && !file}><Send className="size-5" /></Button>
        </div>
      </form>

      {info && conversation && <ConversationInfoDialog conversation={conversation} onClose={() => setInfo(false)} />}
      <ReportDialog target={report} onClose={() => setReport(null)} />
    </div>
  );
}
