"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { BellOff, LogOut, UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogBody, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";
import { PersonRow } from "@/components/social/person-row";
import { useConversations } from "./messages-context";
import { useViewer } from "@/hooks/use-viewer";
import { PERSON_COLUMNS } from "@/lib/data/people";
import { getBrowserClient } from "@/lib/supabase/client";
import { errorMessage, safeSearchTerm } from "@/lib/utils";
import type { ConversationSummary, PersonLite } from "@/lib/types";

export function ConversationInfoDialog({ conversation, onClose }: { conversation: ConversationSummary; onClose: () => void }) {
  const { me } = useViewer();
  const { toast } = useToast();
  const router = useRouter();
  const { reload } = useConversations();
  const [title, setTitle] = useState(conversation.title ?? "");
  const [q, setQ] = useState("");
  const [results, setResults] = useState<PersonLite[]>([]);
  const isAdmin = conversation.role === "admin";
  const memberIds = new Set(conversation.members.map((m) => m.id));

  useEffect(() => {
    const term = safeSearchTerm(q);
    if (!term || !conversation.is_group || !isAdmin) { setResults([]); return; }
    const t = setTimeout(async () => {
      const { data } = await getBrowserClient().from("profiles").select(PERSON_COLUMNS).eq("onboarded", true).or(`display_name.ilike.%${term}%,username.ilike.%${term}%`).limit(8);
      setResults(((data ?? []) as PersonLite[]).filter((p) => !memberIds.has(p.id)));
    }, 250);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);

  const supabase = getBrowserClient();
  async function rename() {
    const { error } = await supabase.from("conversations").update({ title: title.trim() || null }).eq("id", conversation.id);
    if (error) return toast(errorMessage(error), "error");
    toast("Group renamed"); reload();
  }
  async function add(p: PersonLite) {
    const { error } = await supabase.rpc("add_group_members", { cid: conversation.id, members: [p.id] });
    if (error) return toast(errorMessage(error), "error");
    toast(`${p.display_name} added`); setQ(""); reload();
  }
  async function mute() {
    const { error } = await supabase.from("conversation_members").update({ muted: !conversation.muted }).eq("conversation_id", conversation.id).eq("user_id", me.id);
    if (error) return toast(errorMessage(error), "error");
    toast(conversation.muted ? "Notifications on" : "Conversation muted"); reload();
  }
  async function leave() {
    if (!window.confirm(conversation.is_group ? "Leave this group?" : "Delete this conversation from your inbox?")) return;
    const { error } = await supabase.from("conversation_members").delete().eq("conversation_id", conversation.id).eq("user_id", me.id);
    if (error) return toast(errorMessage(error), "error");
    onClose(); await reload(); router.replace("/messages");
  }

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader><DialogTitle>{conversation.is_group ? "Group details" : "Conversation settings"}</DialogTitle></DialogHeader>
        <DialogBody className="space-y-4">
          {conversation.is_group && isAdmin && (
            <div className="flex gap-2"><Input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={80} aria-label="Group name" placeholder="Group name" /><Button variant="outline" onClick={rename}>Save</Button></div>
          )}
          {conversation.is_group && (
            <section aria-label="Members" className="space-y-3">
              <h3 className="text-sm font-bold">{conversation.members.length} members</h3>
              {conversation.members.map((m) => <PersonRow key={m.id} person={{ ...m, is_verified: false, account_type: "personal" }} subtitle={m.role === "admin" ? "Admin" : undefined} />)}
            </section>
          )}
          {conversation.is_group && isAdmin && (
            <section aria-label="Add people" className="space-y-2">
              <h3 className="flex items-center gap-2 text-sm font-bold"><UserPlus className="size-4" /> Add people</h3>
              <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by name" aria-label="Search people to add" />
              {results.map((p) => <PersonRow key={p.id} person={p} action={<Button size="sm" onClick={() => add(p)}>Add</Button>} />)}
            </section>
          )}
          <div className="flex flex-wrap gap-2 border-t border-border pt-4">
            <Button variant="outline" onClick={mute}><BellOff /> {conversation.muted ? "Unmute" : "Mute"}</Button>
            <Button variant="danger" onClick={leave}><LogOut /> {conversation.is_group ? "Leave group" : "Delete chat"}</Button>
          </div>
        </DialogBody>
      </DialogContent>
    </Dialog>
  );
}
