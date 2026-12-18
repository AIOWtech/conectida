import Link from "next/link";
import { cn } from "@/lib/utils";

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" aria-hidden className={cn("size-8", className)}>
      <rect width="64" height="64" rx="16" className="fill-primary" />
      <circle cx="32" cy="32" r="14" fill="none" strokeWidth="5" className="stroke-primary-foreground" />
      <circle cx="46" cy="18" r="5" className="fill-accent" />
    </svg>
  );
}

export function Logo({ className, href = "/" }: { className?: string; href?: string }) {
  return (
    <Link href={href} className={cn("inline-flex items-center gap-2.5 rounded-xl", className)} aria-label="Conectida home">
      <LogoMark />
      <span className="text-lg font-extrabold tracking-tight">Conectida</span>
    </Link>
  );
}
