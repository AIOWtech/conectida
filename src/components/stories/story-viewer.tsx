"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Eye, Send, Trash2, X } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { useToast } from "@/components/ui/toast";
import { useViewer } from "@/hooks/use-viewer";
import { STORY_EMOJIS } from "@/lib/constants";
import { getBrowserClient } from "@/lib/supabase/client";
import { cn, errorMessage, timeAgo } from "@/lib/utils";
import type { StoryGroup } from "./stories-bar";

const IMAGE_MS = 5000;

export function StoryViewer({ groups, startGroup, onClose }: { groups: StoryGroup[]; startGroup: number; onClose: () => void }) {
  const { me } = useViewer();
  const { toast } = useToast();
  const supabase = getBrowserClient();
  const [g, setG] = useState(startGroup);
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const [progress, setProgress] = useState(0);
  const [reply, setReply] = useState("");
  const [viewCount, setViewCount] = useState<number | null>(null);
  const [removed, setRemoved] = useState<Set<string>>(new Set());
  const videoRef = useRef<HTMLVideoElement>(null);

  const group = groups[g];
  const stories = group.stories.filter((s) => !removed.has(s.id));
  const story = stories[i];
  const mine = group.author.id === me.id;

  const next = useCallback(() => {
    if (i < stories.length - 1) setI(i + 1);
    else if (g < groups.length - 1) { setG(g + 1); setI(0); }
    else onClose();
  }, [i, g, stories.length, groups.length, onClose]);

  const prev = useCallback(() => {
    if (i > 0) setI(i - 1);
    else if (g > 0) { setG(g - 1); setI(0); }
  }, [i, g]);

  // Record the view; the owner also sees their view count.
  useEffect(() => {
    if (!story) return;
    setProgress(0);
    if (!mine) supabase.from("story_views").upsert({ story_id: story.id, viewer_id: me.id }, { onConflict: "story_id,viewer_id", ignoreDuplicates: true }).then(() => {});
    else supabase.from("story_views").select("viewer_id", { count: "exact", head: true }).eq("story_id", story.id).then(({ count }) => setViewCount(count ?? 0));
  }, [story?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  // Image timer. Videos drive progress from playback.
  useEffect(() => {
    if (!story || story.media_type === "video") return;
    let raf = 0;
    let last = performance.now();
    let acc = 0;
    const tick = (now: number) => {
      if (!paused) acc += now - last;
      last = now;
      setProgress(Math.min(1, acc / IMAGE_MS));
      if (acc >= IMAGE_MS) return next();
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [story?.id, paused, next]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    paused ? v.pause() : v.play().catch(() => {});
  }, [paused, story?.id]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.tagName === "INPUT") return;
      if (e.key === "ArrowRight") next();
      if (e.key === "ArrowLeft") prev();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [next, prev]);

  async function react(emoji: string) {
    const { error } = await supabase.from("story_reactions").upsert({ story_id: story.id, user_id: me.id, emoji }, { onConflict: "story_id,user_id" });
    toast(error ? errorMessage(error) : `Reacted ${emoji}`, error ? "error" : "success");
  }

  async function sendReply() {
    const body = reply.trim();
    if (!body) return;
    const { error } = await supabase.from("story_replies").insert({ story_id: story.id, author_id: me.id, body });
    if (error) return toast(errorMessage(error), "error");
    setReply("");
    toast("Reply sent");
  }

  async function remove() {
    const { error } = await supabase.from("stories").delete().eq("id", story.id);
    if (error) return toast(errorMessage(error), "error");
    setRemoved((s) => new Set(s).add(story.id));
    if (stories.length <= 1) onClose();
  }

  if (!story) return null;

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent side="full" hideClose className="items-center sm:bg-black/90">
        <DialogTitle className="sr-only">Story by {group.author.display_name}</DialogTitle>
        <div className="relative mx-auto flex h-full w-full max-w-[460px] flex-col overflow-hidden bg-black sm:my-4 sm:h-[calc(100%-2rem)] sm:rounded-2xl">
          <div className="absolute inset-x-0 top-0 z-10 bg-gradient-to-b from-black/60 to-transparent p-3 safe-top">
            <div className="flex gap-1" aria-hidden>
              {stories.map((s, idx) => (
                <div key={s.id} className="h-0.5 flex-1 overflow-hidden rounded-full bg-white/30">
                  <div className="h-full bg-white" style={{ width: `${idx < i ? 100 : idx === i ? progress * 100 : 0}%` }} />
                </div>
              ))}
            </div>
            <div className="mt-3 flex items-center gap-2.5 text-white">
              <Avatar size="sm" src={group.author.avatar_url} name={group.author.display_name} />
              <div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold">{group.author.display_name}</p><p className="text-xs opacity-75">{timeAgo(story.created_at)}</p></div>
              {mine && <button onClick={remove} aria-label="Delete story" className="flex size-9 items-center justify-center rounded-full hover:bg-white/15"><Trash2 className="size-5" /></button>}
              <button onClick={onClose} aria-label="Close stories" className="flex size-9 items-center justify-center rounded-full hover:bg-white/15"><X className="size-5" /></button>
            </div>
          </div>

          <div className="relative flex-1" onPointerDown={() => setPaused(true)} onPointerUp={() => setPaused(false)} onPointerLeave={() => setPaused(false)}>
            {story.media_type === "video" ? (
              <video
                ref={videoRef}
                key={story.id}
                src={story.media_url}
                autoPlay
                playsInline
                onTimeUpdate={(e) => { const v = e.currentTarget; if (v.duration) setProgress(v.currentTime / v.duration); }}
                onEnded={next}
                className="size-full object-contain"
              />
            ) : (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={story.id} src={story.media_url} alt={story.caption ?? "Story"} className="size-full object-contain" />
            )}
            <button aria-label="Previous story" onClick={prev} className="absolute inset-y-0 left-0 w-1/3" />
            <button aria-label="Next story" onClick={next} className="absolute inset-y-0 right-0 w-1/3" />
            {story.caption && <p className="absolute inset-x-0 bottom-3 bg-gradient-to-t from-black/70 to-transparent px-4 pb-2 pt-8 text-center text-sm text-white">{story.caption}</p>}
          </div>

          <div className="bg-black p-3 safe-bottom">
            {mine ? (
              <p className="flex items-center justify-center gap-2 text-sm text-white/80"><Eye className="size-4" />{viewCount ?? 0} view{viewCount === 1 ? "" : "s"}</p>
            ) : (
              <>
                <div className="mb-2.5 flex justify-center gap-1">
                  {STORY_EMOJIS.map((e) => (
                    <button key={e} onClick={() => react(e)} aria-label={`React ${e}`} className="size-10 rounded-full text-xl transition-transform hover:scale-125 active:scale-95">{e}</button>
                  ))}
                </div>
                <form onSubmit={(ev) => { ev.preventDefault(); sendReply(); }} className="flex gap-2" onFocus={() => setPaused(true)} onBlur={() => setPaused(false)}>
                  <input value={reply} onChange={(e) => setReply(e.target.value)} maxLength={500} placeholder={`Reply to ${group.author.display_name.split(" ")[0]}…`} aria-label="Reply to story"
                    className="h-10 flex-1 rounded-full border border-white/30 bg-transparent px-4 text-sm text-white placeholder:text-white/60 focus-visible:border-white" />
                  <button type="submit" disabled={!reply.trim()} aria-label="Send reply" className={cn("flex size-10 items-center justify-center rounded-full bg-white text-black", !reply.trim() && "opacity-40")}><Send className="size-4" /></button>
                </form>
              </>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
