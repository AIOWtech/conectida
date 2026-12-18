"use client";

import { Check, CheckCheck, Flag, MoreHorizontal, Reply, SmilePlus, Trash2 } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Attachment } from "./attachment";
import { MESSAGE_EMOJIS } from "@/lib/constants";
import { cn } from "@/lib/utils";
import type { Message } from "@/lib/types";

export type ReactionMap = Record<string, string[]>; // emoji -> userIds

export function MessageBubble({ message, mine, showAvatar, showName, sender, replyTo, replyToName, reactions, meId, seen, onReply, onReact, onDelete, onReport }: {
  message: Message;
  mine: boolean;
  showAvatar: boolean;
  showName: boolean;
  sender?: { display_name: string; avatar_url: string | null };
  replyTo?: Message | null;
  replyToName?: string;
  reactions: ReactionMap;
  meId: string;
  seen?: boolean;
  onReply: () => void;
  onReact: (emoji: string) => void;
  onDelete: () => void;
  onReport: () => void;
}) {
  const deleted = !!message.deleted_at;
  const time = new Date(message.created_at).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
  const chips = Object.entries(reactions).filter(([, u]) => u.length > 0);

  return (
    <div className={cn("group flex items-end gap-2", mine ? "flex-row-reverse" : "")}>
      <div className="w-7 shrink-0">{!mine && showAvatar && sender && <Avatar src={sender.avatar_url} name={sender.display_name} size="sm" className="size-7" />}</div>
      <div className={cn("flex max-w-[78%] flex-col", mine ? "items-end" : "items-start")}>
        {showName && sender && !mine && <span className="mb-0.5 ml-1 text-xs text-muted-foreground">{sender.display_name}</span>}
        {replyTo && !deleted && (
          <div className="mb-0.5 max-w-full truncate rounded-xl bg-muted px-3 py-1.5 text-xs text-muted-foreground">
            <strong>{replyToName}</strong>: {replyTo.deleted_at ? "Message deleted" : replyTo.body || (replyTo.attachment_type === "image" ? "Photo" : "File")}
          </div>
        )}
        <div className={cn("relative rounded-2xl px-3.5 py-2 text-sm", mine ? "rounded-br-md bg-primary text-primary-foreground" : "rounded-bl-md bg-muted", deleted && "bg-transparent italic text-muted-foreground ring-1 ring-border")}>
          {deleted ? "Message deleted" : (
            <div className="space-y-1.5">
              {message.attachment_path && message.attachment_type && <Attachment path={message.attachment_path} type={message.attachment_type} name={message.attachment_name} />}
              {message.body && <p className="whitespace-pre-wrap break-words">{message.body}</p>}
            </div>
          )}
          {chips.length > 0 && (
            <div className={cn("absolute -bottom-3 flex gap-1", mine ? "right-2" : "left-2")}>
              {chips.map(([emoji, users]) => (
                <button key={emoji} onClick={() => onReact(emoji)} aria-label={`${emoji} ${users.length}`} aria-pressed={users.includes(meId)} className={cn("rounded-full border bg-surface px-1.5 text-xs text-foreground shadow-card", users.includes(meId) ? "border-primary" : "border-border")}>{emoji}{users.length > 1 && <span className="ml-0.5">{users.length}</span>}</button>
              ))}
            </div>
          )}
        </div>
        <span className={cn("mt-1 flex items-center gap-1 text-[11px] text-muted-foreground", chips.length > 0 && "mt-3.5")}>
          {time}
          {mine && !deleted && (seen ? <CheckCheck className="size-3.5 text-primary" aria-label="Seen" /> : <Check className="size-3.5" aria-label="Sent" />)}
        </span>
      </div>
      {!deleted && (
        <div className="mb-5 flex opacity-0 transition-opacity focus-within:opacity-100 group-hover:opacity-100">
          <DropdownMenu>
            <DropdownMenuTrigger asChild><button aria-label="React" className="rounded-full p-1.5 text-muted-foreground hover:bg-muted"><SmilePlus className="size-4" /></button></DropdownMenuTrigger>
            <DropdownMenuContent align={mine ? "end" : "start"} className="flex min-w-0 gap-0.5 p-1.5">
              {MESSAGE_EMOJIS.map((e) => <DropdownMenuItem key={e} onSelect={() => onReact(e)} aria-label={`React ${e}`} className="size-9 justify-center p-0 text-lg">{e}</DropdownMenuItem>)}
            </DropdownMenuContent>
          </DropdownMenu>
          <button aria-label="Reply" onClick={onReply} className="rounded-full p-1.5 text-muted-foreground hover:bg-muted"><Reply className="size-4" /></button>
          <DropdownMenu>
            <DropdownMenuTrigger asChild><button aria-label="More" className="rounded-full p-1.5 text-muted-foreground hover:bg-muted"><MoreHorizontal className="size-4" /></button></DropdownMenuTrigger>
            <DropdownMenuContent align={mine ? "end" : "start"}>
              {mine ? <DropdownMenuItem danger onSelect={onDelete}><Trash2 /> Delete message</DropdownMenuItem> : <DropdownMenuItem danger onSelect={onReport}><Flag /> Report message</DropdownMenuItem>}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      )}
    </div>
  );
}
