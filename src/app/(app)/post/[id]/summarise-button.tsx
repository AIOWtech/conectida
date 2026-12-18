"use client";

import { Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useComposer } from "@/components/feed/composer-context";

export function SummariseButton({ postId }: { postId: string }) {
  const { openAI } = useComposer();
  return (
    <Button variant="outline" onClick={() => openAI({ mode: "summarise", postId })}>
      <Sparkles className="text-accent" /> Summarise this discussion with AI
    </Button>
  );
}
