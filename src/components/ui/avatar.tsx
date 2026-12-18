"use client";

import * as AvatarPrimitive from "@radix-ui/react-avatar";
import { BadgeCheck } from "lucide-react";
import { cn, initials } from "@/lib/utils";

const sizes = { xs: "size-6 text-[10px]", sm: "size-8 text-xs", md: "size-10 text-sm", lg: "size-14 text-base", xl: "size-24 text-2xl", "2xl": "size-32 text-3xl" };

export function Avatar({
  src,
  name,
  size = "md",
  className,
  ring,
}: {
  src?: string | null;
  name: string;
  size?: keyof typeof sizes;
  className?: string;
  ring?: boolean;
}) {
  return (
    <AvatarPrimitive.Root
      className={cn(
        "relative inline-flex shrink-0 select-none overflow-hidden rounded-full bg-primary/10 align-middle",
        sizes[size],
        ring && "ring-2 ring-accent ring-offset-2 ring-offset-surface",
        className
      )}
    >
      {src && <AvatarPrimitive.Image src={src} alt="" className="size-full object-cover" loading="lazy" />}
      <AvatarPrimitive.Fallback className="flex size-full items-center justify-center font-semibold text-primary" delayMs={src ? 300 : 0}>
        {initials(name)}
      </AvatarPrimitive.Fallback>
    </AvatarPrimitive.Root>
  );
}

export function VerifiedBadge({ className }: { className?: string }) {
  return <BadgeCheck aria-label="Verified" className={cn("inline size-4 shrink-0 text-primary", className)} />;
}
