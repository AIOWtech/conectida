"use client";

import * as React from "react";
import dynamic from "next/dynamic";
import type { PostKind } from "@/lib/types";

export interface ComposerOptions {
  kind?: PostKind;
  communityId?: string | null;
  text?: string;
}
export type AIMode = "write" | "improve" | "ideas" | "summarise" | "communities" | "connections" | "discover";
export interface AIOptions {
  mode?: AIMode;
  text?: string;
  postId?: string;
}

const CreatePostDialog = dynamic(() => import("./create-post-dialog").then((m) => m.CreatePostDialog), { ssr: false });
const AIPanel = dynamic(() => import("@/components/ai/ai-panel").then((m) => m.AIPanel), { ssr: false });

const Ctx = React.createContext<{
  openComposer: (o?: ComposerOptions) => void;
  openAI: (o?: AIOptions) => void;
  /** Used by the AI panel to hand approved text to the composer. */
  applyToComposer: (text: string) => void;
}>({ openComposer: () => {}, openAI: () => {}, applyToComposer: () => {} });

export function ComposerProvider({ children }: { children: React.ReactNode }) {
  const [composer, setComposer] = React.useState<(ComposerOptions & { open: boolean; nonce: number }) | null>(null);
  const [ai, setAI] = React.useState<(AIOptions & { open: boolean }) | null>(null);

  const openComposer = React.useCallback((o: ComposerOptions = {}) => setComposer({ ...o, open: true, nonce: Date.now() }), []);
  const openAI = React.useCallback((o: AIOptions = {}) => setAI({ ...o, open: true }), []);
  const applyToComposer = React.useCallback((text: string) => {
    setAI(null);
    setComposer((c) => ({ ...(c ?? {}), text, open: true, nonce: Date.now() }));
  }, []);

  return (
    <Ctx.Provider value={{ openComposer, openAI, applyToComposer }}>
      {children}
      {composer && (
        <CreatePostDialog
          key={composer.nonce}
          open={composer.open}
          onOpenChange={(open) => setComposer((c) => (c ? { ...c, open } : c))}
          initial={composer}
          onAskAI={(text) => openAI({ mode: text ? "improve" : "write", text })}
        />
      )}
      {ai && <AIPanel open={ai.open} onOpenChange={(open) => setAI((a) => (a ? { ...a, open } : a))} initial={ai} />}
    </Ctx.Provider>
  );
}

export const useComposer = () => React.useContext(Ctx);
