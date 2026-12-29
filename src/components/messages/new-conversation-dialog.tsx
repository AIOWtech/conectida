"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, X } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { FieldError, Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";
import { useViewer } from "@/hooks/use-viewer";
import { PERSON_COLUMNS } from "@/lib/data/people";
import { getBrowserClient } from "@/lib/supabase/client";
import { cn, errorMessage, safeSearchTerm } from "@/lib/utils";
import type { PersonLite } from "@/lib/types";

export function NewConversationDialog({ onClose }: { onClose: () => void }) {
  const { me } = useViewer();
  const router = useRouter();
  const { toast } = useToast();
  const [q, setQ] = useState("");
  const [results, setResults] = useState<PersonLite[]>([]);
  const [picked, setPicked] = useState<PersonLite[]>([]);
  const [title, setTitle] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const supabase = getBrowserClient();
    const term = safeSearchTerm(q);
    const t = setTimeout(async () => {
      if (term) {
        const { data } = await supabase.from("profiles").select(PERSON_COLUMNS).eq("onboarded", true).neq("id", me.id).or(`display_name.ilike.%${term}%,username.ilike.%${term}%`).limit(10);
        setResults((data ?? []) as PersonLite[]);
      } else {
        const { data } = await supabase.from("follows").select(`p:profiles!follows_following_id_fkey(${PERSON_COLUMNS})`).eq("follower_id", me.id).limit(10);
        setResults(((data ?? []) as any[]).map((r) => r.p).filter(Boolean));
      }
    }, 200);
    return () => clearTimeout(t);
  }, [q, me.id]);

  const toggle = (p: PersonLite) => setPicked((l) => (l.some((x) => x.id === p.id) ? l.filter((x) => x.id !== p.id) : [...l, p].slice(0, 20)));

  async function start() {
    if (picked.length === 1 && picked[0].is_verified && !me.is_verified) {
      setError("Free accounts cannot message verified accounts. Upgrade to Premium to send a direct message.");
      return;
    }
    setError(null);
    setBusy(true);
    const supabase = getBrowserClient();
    const { data, error } = picked.length === 1
      ? await supabase.rpc("create_direct_conversation", { other: picked[0].id })
      : await supabase.rpc("create_group_conversation", { group_title: title.trim() || picked.map((p) => p.display_name.split(" ")[0]).join(", ").slice(0, 80), members: picked.map((p) => p.id) });
    setBusy(false);
    if (error) return setError(errorMessage(error));
    onClose();
    toast(picked.length > 1 ? "Group created" : "Conversation ready");
    router.push(`/messages/${data}`);
  }

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader><DialogTitle>New message</DialogTitle></DialogHeader>
        <DialogBody className="space-y-3">
          {picked.length > 0 && <div className="flex flex-wrap gap-1.5">{picked.map((p) => <button key={p.id} onClick={() => toggle(p)} className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 py-1 pl-1 pr-2.5 text-sm font-semibold text-primary" aria-label={`Remove ${p.display_name}`}><Avatar src={p.avatar_url} name={p.display_name} size="xs" />{p.display_name.split(" ")[0]}<X className="size-3.5" /></button>)}</div>}
          {picked.length > 1 && <Input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={80} placeholder="Group name (optional)" aria-label="Group name" />}
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search people by name or username" aria-label="Search people" autoFocus />
          <ul className="max-h-64 overflow-y-auto">
            {results.length === 0 && <li className="py-6 text-center text-sm text-muted-foreground">{q ? "No people found." : "Search for someone to message."}</li>}
            {results.map((p) => {
              const on = picked.some((x) => x.id === p.id);
              return (
                <li key={p.id}>
                  <button onClick={() => toggle(p)} aria-pressed={on} className={cn("flex w-full items-center gap-3 rounded-xl px-2 py-2 text-left hover:bg-muted", on && "bg-primary/5")}>
                    <Avatar src={p.avatar_url} name={p.display_name} /><span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold">{p.display_name}</span><span className="block truncate text-xs text-muted-foreground">@{p.username}</span></span>
                    {on && <Check className="size-4 text-primary" />}
                  </button>
                </li>
              );
            })}
          </ul>
          {picked.length === 1 && picked[0].is_verified && !me.is_verified && <p className="text-xs text-amber-600">Free accounts can’t send direct messages to verified accounts. Premium members can message everyone.</p>}
          <FieldError message={error} />
        </DialogBody>
        <DialogFooter><Button variant="ghost" onClick={onClose}>Cancel</Button><Button onClick={start} loading={busy} disabled={picked.length === 0}>{picked.length > 1 ? "Create group" : "Message"}</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
