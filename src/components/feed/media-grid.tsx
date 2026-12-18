"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight, Play } from "lucide-react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import type { PostMedia } from "@/lib/types";

export function MediaGrid({ media }: { media: PostMedia[] }) {
  const [viewer, setViewer] = useState<number | null>(null);
  if (media.length === 0) return null;
  const shown = media.slice(0, 4);
  const extra = media.length - 4;

  const layout =
    shown.length === 1 ? "grid-cols-1" : shown.length === 2 ? "grid-cols-2" : "grid-cols-2";

  return (
    <>
      <div className={cn("mt-3 grid gap-1 overflow-hidden rounded-xl border border-border", layout)}>
        {shown.map((m, i) => (
          <button
            key={m.id}
            onClick={() => setViewer(i)}
            aria-label={m.media_type === "video" ? "Play video" : `Open photo ${i + 1} of ${media.length}`}
            className={cn(
              "relative block overflow-hidden bg-muted",
              shown.length === 1 ? "aspect-[4/3] sm:aspect-[16/10]" : "aspect-square",
              shown.length === 3 && i === 0 && "row-span-2 aspect-auto h-full"
            )}
          >
            {m.media_type === "video" ? (
              <>
                <video src={m.url} preload="metadata" muted playsInline className="size-full object-cover" />
                <span className="absolute inset-0 flex items-center justify-center bg-black/20">
                  <span className="flex size-12 items-center justify-center rounded-full bg-black/60 text-white"><Play className="size-5 fill-current" /></span>
                </span>
              </>
            ) : (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={m.url} alt="" loading="lazy" decoding="async" className="size-full object-cover" />
            )}
            {i === 3 && extra > 0 && <span className="absolute inset-0 flex items-center justify-center bg-black/55 text-2xl font-bold text-white">+{extra}</span>}
          </button>
        ))}
      </div>

      <Dialog open={viewer !== null} onOpenChange={(o) => !o && setViewer(null)}>
        <DialogContent side="full" className="items-center justify-center">
          <DialogTitle className="sr-only">Media viewer</DialogTitle>
          {viewer !== null && (
            <div className="relative flex size-full items-center justify-center">
              {media[viewer].media_type === "video" ? (
                <video key={media[viewer].id} src={media[viewer].url} controls autoPlay playsInline className="max-h-full max-w-full" />
              ) : (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={media[viewer].url} alt="" className="max-h-full max-w-full object-contain" />
              )}
              {media.length > 1 && (
                <>
                  <button aria-label="Previous" onClick={() => setViewer((viewer + media.length - 1) % media.length)} className="absolute left-3 top-1/2 flex size-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25"><ChevronLeft /></button>
                  <button aria-label="Next" onClick={() => setViewer((viewer + 1) % media.length)} className="absolute right-3 top-1/2 flex size-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25"><ChevronRight /></button>
                  <span className="absolute bottom-4 left-1/2 -translate-x-1/2 rounded-full bg-black/60 px-3 py-1 text-xs text-white">{viewer + 1} / {media.length}</span>
                </>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
