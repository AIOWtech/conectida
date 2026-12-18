"use client";

import { BarChart3, ImagePlus, Sparkles, Video } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { useViewer } from "@/hooks/use-viewer";
import { useComposer } from "./composer-context";
import type { PostKind } from "@/lib/types";

export function QuickComposer({ communityId }: { communityId?: string | null }) {
  const { me } = useViewer();
  const { openComposer, openAI } = useComposer();
  const open = (kind?: PostKind) => openComposer({ kind, communityId });
  return (
    <section className="card p-3.5" aria-label="Create a post">
      <div className="flex items-center gap-3">
        <Avatar src={me.avatar_url} name={me.display_name} />
        <button onClick={() => open()} className="h-11 flex-1 rounded-full border border-border bg-muted/60 px-4 text-left text-sm text-muted-foreground transition-colors hover:bg-muted">
          Share an idea, ask a question, post an update…
        </button>
      </div>
      <div className="mt-3 flex items-center justify-between gap-1 border-t border-border pt-2 text-sm font-semibold text-muted-foreground">
        {[
          { label: "Photo", icon: <ImagePlus className="size-5 text-primary" />, kind: "image" as PostKind },
          { label: "Video", icon: <Video className="size-5 text-primary" />, kind: "video" as PostKind },
          { label: "Poll", icon: <BarChart3 className="size-5 text-primary" />, kind: "poll" as PostKind },
        ].map((b) => (
          <button key={b.label} onClick={() => open(b.kind)} className="flex flex-1 items-center justify-center gap-2 rounded-xl py-2 hover:bg-muted">{b.icon}{b.label}</button>
        ))}
        <button onClick={() => openAI({ mode: "write" })} className="flex flex-1 items-center justify-center gap-2 rounded-xl py-2 hover:bg-muted"><Sparkles className="size-5 text-accent" />Write with AI</button>
      </div>
    </section>
  );
}
