"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Plus } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { ErrorState, Skeleton } from "@/components/ui/states";
import { useToast } from "@/components/ui/toast";
import { StoryViewer } from "./story-viewer";
import { useViewer } from "@/hooks/use-viewer";
import { uploadPublic, validateMedia } from "@/lib/data/upload";
import { getBrowserClient } from "@/lib/supabase/client";
import { cn, errorMessage } from "@/lib/utils";
import type { PersonLite } from "@/lib/types";

export interface Story {
  id: string;
  author_id: string;
  media_url: string;
  media_type: "image" | "video";
  caption: string | null;
  created_at: string;
  expires_at: string;
}
export interface StoryGroup {
  author: PersonLite;
  stories: Story[];
  allSeen: boolean;
}

export function StoriesBar() {
  const { me } = useViewer();
  const { toast } = useToast();
  const supabase = getBrowserClient();
  const fileRef = useRef<HTMLInputElement>(null);
  const [groups, setGroups] = useState<StoryGroup[] | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [active, setActive] = useState<number | null>(null);
  const [uploading, setUploading] = useState(false);

  const load = useCallback(async () => {
    setLoadError(false);
    try {
      const [{ data: follows, error: followsError }, { data: stories, error: storiesError }] = await Promise.all([
        supabase.from("follows").select("following_id").eq("follower_id", me.id),
        supabase
          .from("stories")
          .select("*, author:profiles!stories_author_id_fkey(id, username, display_name, avatar_url, is_verified, account_type)")
          .gt("expires_at", new Date().toISOString())
          .order("created_at", { ascending: true })
          .limit(200),
      ]);
      if (followsError) throw followsError;
      if (storiesError) throw storiesError;

      const allowed = new Set([me.id, ...(follows ?? []).map((f) => f.following_id)]);
      const rows = ((stories ?? []) as any[]).filter((s) => allowed.has(s.author_id) && s.author);
      const ids = rows.map((r) => r.id);
      const { data: views, error: viewsError } = ids.length
        ? await supabase.from("story_views").select("story_id").eq("viewer_id", me.id).in("story_id", ids)
        : { data: [] as { story_id: string }[], error: null };
      if (viewsError) throw viewsError;

      const seen = new Set((views ?? []).map((v) => v.story_id));
      const map = new Map<string, StoryGroup>();
      rows.forEach((r) => {
        const g = map.get(r.author_id) ?? { author: r.author as PersonLite, stories: [], allSeen: true };
        g.stories.push(r as Story);
        if (!seen.has(r.id)) g.allSeen = false;
        map.set(r.author_id, g);
      });
      const list = [...map.values()];
      // Own stories first, then unseen, then seen.
      list.sort((a, b) => (a.author.id === me.id ? -1 : b.author.id === me.id ? 1 : Number(a.allSeen) - Number(b.allSeen)));
      setGroups(list);
    } catch {
      setGroups([]);
      setLoadError(true);
    }
  }, [supabase, me.id]);

  useEffect(() => { load(); }, [load]);

  async function addStory(file: File | undefined) {
    if (!file) return;
    const problem = validateMedia(file);
    if (problem) return toast(problem, "error");
    setUploading(true);
    try {
      const url = await uploadPublic(supabase, "story-media", me.id, file);
      const { error } = await supabase.from("stories").insert({ author_id: me.id, media_url: url, media_type: file.type.startsWith("video/") ? "video" : "image" });
      if (error) throw error;
      toast("Story added. It will disappear in 24 hours.");
      await load();
    } catch (e) {
      toast(errorMessage(e), "error");
    } finally {
      setUploading(false);
    }
  }

  const mine = groups?.find((g) => g.author.id === me.id);

  return (
    <section aria-label="Stories" className="card p-3">
      <div className="scroll-hide flex gap-3 overflow-x-auto">
        <div className="flex w-[68px] shrink-0 flex-col items-center gap-1.5">
          <button onClick={() => (mine ? setActive(groups!.indexOf(mine)) : fileRef.current?.click())} aria-label={mine ? "View your story" : "Add a story"} className="relative">
            <Avatar size="lg" src={me.avatar_url} name={me.display_name} ring={!!mine} />
            <span
              role="button"
              tabIndex={0}
              aria-label="Add a story"
              onClick={(e) => { e.stopPropagation(); fileRef.current?.click(); }}
              onKeyDown={(e) => { if (e.key === "Enter") { e.stopPropagation(); fileRef.current?.click(); } }}
              className="absolute -bottom-0.5 -right-0.5 flex size-6 items-center justify-center rounded-full border-2 border-surface bg-primary text-primary-foreground"
            >
              <Plus className="size-3.5" />
            </span>
          </button>
          <span className="w-full truncate text-center text-xs font-medium">{uploading ? "Uploading…" : "Your story"}</span>
        </div>
        <input ref={fileRef} type="file" accept="image/*,video/*" hidden onChange={(e) => { addStory(e.target.files?.[0]); e.target.value = ""; }} />

        {groups === null
          ? [0, 1, 2, 3].map((i) => <Skeleton key={i} className="size-14 shrink-0 rounded-full" />)
          : groups.map((g, i) =>
              g.author.id === me.id ? null : (
                <button key={g.author.id} onClick={() => setActive(i)} className="flex w-[68px] shrink-0 flex-col items-center gap-1.5" aria-label={`View ${g.author.display_name}'s story`}>
                  <span className={cn("rounded-full p-0.5", g.allSeen ? "bg-border" : "bg-gradient-to-tr from-accent to-primary")}>
                    <span className="block rounded-full border-2 border-surface"><Avatar size="lg" src={g.author.avatar_url} name={g.author.display_name} /></span>
                  </span>
                  <span className="w-full truncate text-center text-xs font-medium">{g.author.display_name.split(" ")[0]}</span>
                </button>
              )
            )}
      </div>
      {loadError && <ErrorState message="Stories couldn't be loaded." onRetry={load} />}
      {groups && !loadError && groups.filter((g) => g.author.id !== me.id).length === 0 && !mine && (
        <p className="mt-2 text-xs text-muted-foreground">Stories from people you follow appear here for 24 hours.</p>
      )}
      {groups && active !== null && (
        <StoryViewer groups={groups} startGroup={active} onClose={() => { setActive(null); load(); }} />
      )}
    </section>
  );
}
