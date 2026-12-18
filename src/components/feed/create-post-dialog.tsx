"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ImagePlus, Plus, Sparkles, Trash2, Video, X } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { FieldError, Input, Select, Textarea } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";
import { useViewer } from "@/hooks/use-viewer";
import { MAX_IMAGES, POST_KINDS } from "@/lib/constants";
import { uploadPublic, validateMedia } from "@/lib/data/upload";
import { getBrowserClient } from "@/lib/supabase/client";
import { cn, errorMessage } from "@/lib/utils";
import { firstError, postSchema } from "@/lib/validation";
import type { PostKind } from "@/lib/types";
import type { ComposerOptions } from "./composer-context";

export const POST_PUBLISHED_EVENT = "conectida:post-published";

type Local = { file: File; preview: string };

export function CreatePostDialog({
  open,
  onOpenChange,
  initial,
  onAskAI,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  initial: ComposerOptions;
  onAskAI: (text: string) => void;
}) {
  const { me } = useViewer();
  const { toast } = useToast();
  const router = useRouter();
  const supabase = getBrowserClient();
  const photoRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLInputElement>(null);

  const [kind, setKind] = useState<PostKind>(initial.kind ?? "text");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState(initial.text ?? "");
  const [linkUrl, setLinkUrl] = useState("");
  const [options, setOptions] = useState(["", ""]);
  const [media, setMedia] = useState<Local[]>([]);
  const [communityId, setCommunityId] = useState<string>(initial.communityId ?? "");
  const [communities, setCommunities] = useState<{ id: string; name: string }[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const canAnnounce = me.account_type !== "personal";
  const kinds = POST_KINDS.filter((k) => k.value !== "announcement" || canAnnounce);
  const hasTitle = kind === "article" || kind === "question" || kind === "announcement";

  useEffect(() => {
    let cancelled = false;
    supabase
      .from("community_members")
      .select("community:communities(id, name)")
      .eq("user_id", me.id)
      .eq("status", "active")
      .then(({ data }) => {
        if (!cancelled) setCommunities((data ?? []).map((r: any) => r.community).filter(Boolean));
      });
    return () => { cancelled = true; };
  }, [supabase, me.id]);

  function addFiles(files: FileList | null, type: "image" | "video") {
    if (!files) return;
    setError(null);
    const list = Array.from(files);
    for (const f of list) {
      const problem = validateMedia(f);
      if (problem) return setError(problem);
      if (type === "image" && !f.type.startsWith("image/")) return setError("Choose image files only.");
      if (type === "video" && !f.type.startsWith("video/")) return setError("Choose a video file.");
    }
    if (type === "video") {
      setMedia([{ file: list[0], preview: URL.createObjectURL(list[0]) }]);
      setKind("video");
    } else {
      const base = media.some((m) => m.file.type.startsWith("video/")) ? [] : media;
      const merged = [...base, ...list.map((file) => ({ file, preview: URL.createObjectURL(file) }))].slice(0, MAX_IMAGES);
      setMedia(merged);
      setKind("image");
    }
  }

  async function publish() {
    setError(null);
    const pollOptions = options.map((o) => o.trim()).filter(Boolean);
    const parsed = postSchema.safeParse({
      kind,
      title: hasTitle ? title : undefined,
      body,
      linkUrl: kind === "link" ? linkUrl : undefined,
      pollOptions: kind === "poll" ? pollOptions : undefined,
    });
    if (!parsed.success) return setError(kind === "poll" && pollOptions.length < 2 ? "Add at least two poll options." : firstError(parsed.error));
    if (kind === "link" && !linkUrl) return setError("Add a link.");
    if ((kind === "image" || kind === "video") && media.length === 0) return setError("Add at least one file.");
    if (hasTitle && !title.trim()) return setError("Add a title.");
    if (!body.trim() && media.length === 0 && kind !== "poll" && kind !== "link") return setError("Write something first.");
    if (kind === "poll" && !body.trim()) return setError("Ask a question for your poll.");

    setBusy(true);
    let postId: string | null = null;
    try {
      const { data: post, error: postErr } = await supabase
        .from("posts")
        .insert({
          author_id: me.id,
          community_id: communityId || null,
          kind,
          title: hasTitle ? title.trim() : null,
          body: body.trim(),
          link_url: kind === "link" ? linkUrl.trim() : null,
        })
        .select("id")
        .single();
      if (postErr) throw postErr;
      postId = post.id;

      if (media.length) {
        const urls = await Promise.all(media.map((m) => uploadPublic(supabase, "post-media", me.id, m.file)));
        const { error: mErr } = await supabase.from("post_media").insert(
          urls.map((url, position) => ({ post_id: postId, url, position, media_type: media[position].file.type.startsWith("video/") ? "video" : "image" }))
        );
        if (mErr) throw mErr;
      }
      if (kind === "poll") {
        const { error: oErr } = await supabase.from("poll_options").insert(pollOptions.map((label, position) => ({ post_id: postId, label, position })));
        if (oErr) throw oErr;
      }
      toast("Post published");
      window.dispatchEvent(new Event(POST_PUBLISHED_EVENT));
      onOpenChange(false);
      router.refresh();
    } catch (e) {
      // Do not leave a half-built post behind.
      if (postId) await supabase.from("posts").delete().eq("id", postId);
      setError(errorMessage(e));
      setBusy(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={(o) => !busy && onOpenChange(o)}>
      <DialogContent>
        <DialogHeader><DialogTitle>Create post</DialogTitle></DialogHeader>
        <DialogBody className="space-y-4">
          <div className="flex items-center gap-3">
            <Avatar src={me.avatar_url} name={me.display_name} />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold">{me.display_name}</p>
              <Select aria-label="Post to" value={communityId} onChange={(e) => setCommunityId(e.target.value)} className="mt-0.5 h-8 w-auto max-w-full rounded-lg py-0 text-xs">
                <option value="">Everyone</option>
                {communities.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </Select>
            </div>
          </div>

          <div className="scroll-hide -mx-1 flex gap-1.5 overflow-x-auto px-1" role="tablist" aria-label="Post type">
            {kinds.map((k) => (
              <button key={k.value} role="tab" aria-selected={kind === k.value} onClick={() => setKind(k.value)}
                className={cn("shrink-0 rounded-full px-3.5 py-1.5 text-sm font-semibold transition-colors", kind === k.value ? "bg-primary text-primary-foreground" : "bg-muted hover:bg-muted/70")}>
                {k.label}
              </button>
            ))}
          </div>

          {hasTitle && <Input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={160} placeholder={kind === "question" ? "Your question" : "Title"} aria-label="Title" />}
          <Textarea
            value={body}
            onChange={(e) => setBody(e.target.value)}
            maxLength={10000}
            rows={kind === "article" ? 10 : 5}
            placeholder={kind === "poll" ? "Ask a question…" : kind === "question" ? "Add context (optional)" : "What do you want to talk about? Use #topics and @mentions."}
            aria-label="Post text"
            className="min-h-[120px] border-0 bg-transparent px-0 text-base focus-visible:ring-0 focus-visible:ring-offset-0"
          />

          {kind === "link" && <Input value={linkUrl} onChange={(e) => setLinkUrl(e.target.value)} placeholder="https://" inputMode="url" aria-label="Link URL" />}

          {kind === "poll" && (
            <div className="space-y-2">
              {options.map((o, i) => (
                <div key={i} className="flex gap-2">
                  <Input value={o} maxLength={80} placeholder={`Option ${i + 1}`} aria-label={`Option ${i + 1}`} onChange={(e) => setOptions((s) => s.map((x, j) => (j === i ? e.target.value : x)))} />
                  {options.length > 2 && <Button variant="ghost" size="icon" aria-label="Remove option" onClick={() => setOptions((s) => s.filter((_, j) => j !== i))}><X /></Button>}
                </div>
              ))}
              {options.length < 4 && <Button variant="outline" size="sm" onClick={() => setOptions((s) => [...s, ""])}><Plus /> Add option</Button>}
            </div>
          )}

          {media.length > 0 && (
            <div className="grid grid-cols-3 gap-2">
              {media.map((m, i) => (
                <div key={m.preview} className="relative aspect-square overflow-hidden rounded-xl bg-muted">
                  {m.file.type.startsWith("video/") ? <video src={m.preview} muted className="size-full object-cover" /> : /* eslint-disable-next-line @next/next/no-img-element */ <img src={m.preview} alt="" className="size-full object-cover" />}
                  <button aria-label="Remove file" onClick={() => setMedia((s) => s.filter((_, j) => j !== i))} className="absolute right-1.5 top-1.5 flex size-7 items-center justify-center rounded-full bg-black/60 text-white"><Trash2 className="size-3.5" /></button>
                </div>
              ))}
            </div>
          )}
          <FieldError message={error} />
          <input ref={photoRef} type="file" accept="image/*" multiple hidden onChange={(e) => { addFiles(e.target.files, "image"); e.target.value = ""; }} />
          <input ref={videoRef} type="file" accept="video/*" hidden onChange={(e) => { addFiles(e.target.files, "video"); e.target.value = ""; }} />
        </DialogBody>
        <DialogFooter className="justify-between">
          <div className="flex gap-1">
            <Button variant="ghost" size="icon" aria-label="Add photos" onClick={() => photoRef.current?.click()}><ImagePlus className="size-5 text-primary" /></Button>
            <Button variant="ghost" size="icon" aria-label="Add video" onClick={() => videoRef.current?.click()}><Video className="size-5 text-primary" /></Button>
            <Button variant="ghost" size="icon" aria-label="Get help from Conectida AI" onClick={() => onAskAI(body)}><Sparkles className="size-5 text-accent" /></Button>
          </div>
          <Button onClick={publish} loading={busy}>Post</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
