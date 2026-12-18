"use client";

import { useEffect, useState } from "react";
import { FileText } from "lucide-react";
import { getBrowserClient } from "@/lib/supabase/client";

/** Private attachments are served through short-lived signed URLs. */
export function Attachment({ path, type, name }: { path: string; type: "image" | "file"; name: string | null }) {
  const [url, setUrl] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let alive = true;
    getBrowserClient().storage.from("message-attachments").createSignedUrl(path, 3600).then(({ data, error }) => {
      if (!alive) return;
      if (error || !data) setFailed(true); else setUrl(data.signedUrl);
    });
    return () => { alive = false; };
  }, [path]);

  if (failed) return <p className="text-xs italic opacity-70">Attachment unavailable</p>;
  if (!url) return <div className="h-32 w-48 animate-pulse rounded-xl bg-black/10" aria-hidden />;
  if (type === "image") return <a href={url} target="_blank" rel="noopener noreferrer"><img src={url} alt={name ?? "Shared photo"} className="max-h-72 max-w-full rounded-xl object-cover" loading="lazy" /></a>;
  return (
    <a href={url} target="_blank" rel="noopener noreferrer" download={name ?? undefined} className="flex items-center gap-2 rounded-xl bg-black/10 px-3 py-2 text-sm font-medium underline-offset-2 hover:underline">
      <FileText className="size-5 shrink-0" /><span className="truncate">{name ?? "File"}</span>
    </a>
  );
}
