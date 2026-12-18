"use client";

import { useState } from "react";
import { Lightbulb, Layers, ListChecks, Sparkles, Telescope, UserPlus, Wand2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";
import { useComposer, type AIMode, type AIOptions } from "@/components/feed/composer-context";
import { cn } from "@/lib/utils";

const MODES: { mode: AIMode; label: string; icon: React.ReactNode; hint: string; needsText: boolean; textLabel?: string }[] = [
  { mode: "write", label: "Write a post", icon: <Wand2 />, hint: "Tell me what the post is about.", needsText: true, textLabel: "Topic" },
  { mode: "improve", label: "Improve writing", icon: <Sparkles />, hint: "Paste your draft and I will polish it.", needsText: true, textLabel: "Your draft" },
  { mode: "ideas", label: "Content ideas", icon: <Lightbulb />, hint: "Optionally add a focus area.", needsText: false, textLabel: "Focus (optional)" },
  { mode: "communities", label: "Find communities", icon: <Layers />, hint: "Suggestions based on your profile.", needsText: false },
  { mode: "connections", label: "Find connections", icon: <UserPlus />, hint: "People worth following, from your network.", needsText: false },
  { mode: "discover", label: "Discover topics", icon: <Telescope />, hint: "Trending topics that fit your interests.", needsText: false },
  { mode: "summarise", label: "Summarise discussion", icon: <ListChecks />, hint: "Open a post's comments and use this to summarise the thread.", needsText: false },
];

export function AIPanel({ open, onOpenChange, initial }: { open: boolean; onOpenChange: (o: boolean) => void; initial: AIOptions }) {
  const { toast } = useToast();
  const { applyToComposer } = useComposer();
  const [mode, setMode] = useState<AIMode>(initial.mode ?? "write");
  const [input, setInput] = useState(initial.text ?? "");
  const [output, setOutput] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const current = MODES.find((m) => m.mode === mode)!;
  const canPublish = mode === "write" || mode === "improve" || mode === "ideas";
  const needsPost = mode === "summarise" && !initial.postId;

  async function run() {
    setBusy(true);
    setError(null);
    setOutput("");
    try {
      const res = await fetch("/api/ai", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ action: mode, text: input || undefined, postId: initial.postId }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error ?? "The assistant could not respond.");
      setOutput(json.text);
    } catch (e) {
      setError(e instanceof Error ? e.message : "The assistant could not respond.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2"><Sparkles className="size-4 text-accent" /> Conectida AI</DialogTitle>
        </DialogHeader>
        <DialogBody className="space-y-4">
          <div className="scroll-hide -mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1" role="tablist" aria-label="AI assistant tasks">
            {MODES.map((m) => (
              <button
                key={m.mode}
                role="tab"
                aria-selected={mode === m.mode}
                onClick={() => { setMode(m.mode); setOutput(""); setError(null); }}
                className={cn("flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold [&_svg]:size-3.5", mode === m.mode ? "border-primary bg-primary/10 text-primary" : "border-border hover:bg-muted")}
              >
                {m.icon}{m.label}
              </button>
            ))}
          </div>

          <p className="text-sm text-muted-foreground">{current.hint}</p>

          {(current.needsText || mode === "ideas") && (
            <div>
              <label htmlFor="ai-input" className="mb-1.5 block text-sm font-medium">{current.textLabel}</label>
              <Textarea id="ai-input" value={input} onChange={(e) => setInput(e.target.value)} maxLength={4000} />
            </div>
          )}
          {needsPost && <p className="rounded-xl bg-muted p-3 text-sm">Open a post&apos;s comment thread and choose Summarise from the AI button on that post to use this task.</p>}

          {error && <p role="alert" className="rounded-xl bg-danger/10 p-3 text-sm text-danger">{error}</p>}

          {output && (
            <div>
              <label htmlFor="ai-output" className="mb-1.5 block text-sm font-medium">Draft (you can edit it)</label>
              <Textarea id="ai-output" value={output} onChange={(e) => setOutput(e.target.value)} className="min-h-40" />
              <p className="mt-1.5 text-xs text-muted-foreground">Nothing is published until you review it and press Post.</p>
            </div>
          )}
        </DialogBody>
        <DialogFooter>
          {output && (
            <Button variant="outline" onClick={async () => { await navigator.clipboard.writeText(output); toast("Copied"); }}>Copy</Button>
          )}
          {output && canPublish && <Button variant="accent" onClick={() => applyToComposer(output)}>Use in post</Button>}
          <Button onClick={run} loading={busy} disabled={needsPost || (current.needsText && !input.trim())}>{output ? "Regenerate" : "Generate"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
