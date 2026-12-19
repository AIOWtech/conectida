"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import { Crown, LogOut, Menu, Monitor, Moon, Pencil, Plus, Search, Settings, Sparkles, Sun, User } from "lucide-react";
import { Logo } from "@/components/logo";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { ComposerProvider, useComposer } from "@/components/feed/composer-context";
import { NavIcon } from "./nav-icon";
import { NAV_ITEMS } from "@/lib/constants";
import { PresenceProvider } from "@/hooks/use-presence";
import { useUnread } from "@/hooks/use-unread";
import { ViewerProvider, type Preferences } from "@/hooks/use-viewer";
import { getBrowserClient } from "@/lib/supabase/client";
import { cn, formatCount } from "@/lib/utils";
import type { Profile } from "@/lib/types";

const NO_RIGHT_RAIL = ["/messages", "/videos", "/settings"];

function isActive(pathname: string, href: string) {
  if (href === "/") return pathname === "/";
  if (href === "/profile") return pathname === "/profile" || pathname.startsWith("/profile/");
  return pathname === href || pathname.startsWith(href + "/");
}

function Badge({ n }: { n: number }) {
  if (n <= 0) return null;
  return (
    <span className="ml-auto inline-flex min-w-5 items-center justify-center rounded-full bg-accent px-1.5 text-[11px] font-bold leading-5 text-accent-foreground" aria-label={`${n} unread`}>
      {n > 99 ? "99+" : formatCount(n)}
    </span>
  );
}

function SideNav({ unread, myUsername, onNavigate }: { unread: { notifications: number; messages: number }; myUsername: string; onNavigate?: () => void }) {
  const pathname = usePathname();
  return (
    <nav aria-label="Main" className="flex flex-col gap-0.5">
      {NAV_ITEMS.map((item) => {
        const href = item.href === "/profile" ? `/profile/${myUsername}` : item.href;
        const active = isActive(pathname, item.href);
        const badge = item.href === "/notifications" ? unread.notifications : item.href === "/messages" ? unread.messages : 0;
        return (
          <Link
            key={item.href}
            href={href}
            onClick={onNavigate}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex items-center gap-3 rounded-xl px-3 py-2.5 text-[15px] font-semibold transition-colors",
              active ? "bg-primary/10 text-primary" : "text-foreground/80 hover:bg-muted hover:text-foreground"
            )}
          >
            <NavIcon name={item.icon} />
            {item.label}
            <Badge n={badge} />
          </Link>
        );
      })}
    </nav>
  );
}

function ThemeMenu() {
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = React.useState(false);
  React.useEffect(() => setMounted(true), []);
  const Icon = !mounted ? Sun : theme === "dark" ? Moon : theme === "light" ? Sun : Monitor;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" aria-label="Change theme"><Icon className="size-5" /></Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent>
        <DropdownMenuItem onSelect={() => setTheme("light")}><Sun /> Light</DropdownMenuItem>
        <DropdownMenuItem onSelect={() => setTheme("dark")}><Moon /> Dark</DropdownMenuItem>
        <DropdownMenuItem onSelect={() => setTheme("system")}><Monitor /> System</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function AccountMenu({ me }: { me: Profile }) {
  const router = useRouter();
  async function signOut() {
    await getBrowserClient().auth.signOut();
    router.replace("/sign-in");
    router.refresh();
  }
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button aria-label="Account menu" className="rounded-full"><Avatar src={me.avatar_url} name={me.display_name} size="md" /></button>
      </DropdownMenuTrigger>
      <DropdownMenuContent className="w-56">
        <DropdownMenuLabel>
          <span className="block truncate text-sm font-semibold text-foreground">{me.display_name}</span>
          <span className="block truncate font-normal">@{me.username}</span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={() => router.push(`/profile/${me.username}`)}><User /> View profile</DropdownMenuItem>
        <DropdownMenuItem onSelect={() => router.push("/plans")}><Crown /> Plans & billing</DropdownMenuItem>
        <DropdownMenuItem onSelect={() => router.push("/settings")}><Settings /> Settings</DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem danger onSelect={signOut}><LogOut /> Sign out</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function SearchBox({ className }: { className?: string }) {
  const router = useRouter();
  const [q, setQ] = React.useState("");
  return (
    <form
      role="search"
      className={cn("relative", className)}
      onSubmit={(e) => {
        e.preventDefault();
        if (q.trim()) router.push(`/search?q=${encodeURIComponent(q.trim())}`);
      }}
    >
      <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
      <input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        aria-label="Search Conectida"
        placeholder="Search people, posts, communities…"
        className="h-10 w-full rounded-full border border-transparent bg-muted pl-10 pr-4 text-sm placeholder:text-muted-foreground focus-visible:border-primary focus-visible:bg-surface"
      />
    </form>
  );
}

function Shell({ me, unread, rightRail, children }: { me: Profile; unread: { notifications: number; messages: number }; rightRail: React.ReactNode; children: React.ReactNode }) {
  const pathname = usePathname();
  const { openComposer, openAI } = useComposer();
  const [drawer, setDrawer] = React.useState(false);

  const inChat = /^\/messages\/[^/]+/.test(pathname);
  const fullWidth = pathname.startsWith("/messages") || pathname.startsWith("/videos");
  const showRail = !NO_RIGHT_RAIL.some((p) => pathname === p || pathname.startsWith(p + "/"));

  return (
    <div className="min-h-dvh">
      {/* Desktop top bar */}
      <header className="sticky top-0 z-40 hidden h-16 items-center gap-4 border-b border-border bg-surface/85 px-6 backdrop-blur lg:flex">
        <div className="w-[15rem] shrink-0"><Logo /></div>
        <SearchBox className="w-full max-w-xl" />
        <div className="ml-auto flex items-center gap-1.5">
          <Button onClick={() => openComposer()} className="mr-1"><Plus /> Create post</Button>
          <Button variant="ghost" size="icon" aria-label="Open Conectida AI" onClick={() => openAI({ mode: "write" })}><Sparkles className="size-5 text-accent" /></Button>
          <ThemeMenu />
          <AccountMenu me={me} />
        </div>
      </header>

      {/* Mobile compact header */}
      {!inChat && (
        <header className="sticky top-0 z-40 flex h-14 items-center gap-1 border-b border-border bg-surface/90 px-2 backdrop-blur safe-top lg:hidden">
          <Button variant="ghost" size="icon" aria-label="Open navigation" onClick={() => setDrawer(true)}><Menu className="size-5" /></Button>
          <Logo className="mr-auto" />
          <Button variant="ghost" size="icon" aria-label="Conectida AI" onClick={() => openAI({ mode: "write" })}><Sparkles className="size-5 text-accent" /></Button>
          <Button variant="ghost" size="icon" asChild aria-label="Search"><Link href="/search"><Search className="size-5" /></Link></Button>
        </header>
      )}

      {/* Slide-out navigation (mobile / tablet) */}
      <Dialog open={drawer} onOpenChange={setDrawer}>
        <DialogContent side="left" hideClose className="p-4 safe-top">
          <DialogTitle className="sr-only">Navigation</DialogTitle>
          <div className="mb-4 flex items-center justify-between">
            <Logo />
            <ThemeMenu />
          </div>
          <Link href={`/profile/${me.username}`} onClick={() => setDrawer(false)} className="mb-3 flex items-center gap-3 rounded-xl bg-muted p-3">
            <Avatar src={me.avatar_url} name={me.display_name} />
            <span className="min-w-0">
              <span className="block truncate text-sm font-semibold">{me.display_name}</span>
              <span className="block truncate text-xs text-muted-foreground">@{me.username}</span>
            </span>
          </Link>
          <div className="min-h-0 flex-1 overflow-y-auto"><SideNav unread={unread} myUsername={me.username} onNavigate={() => setDrawer(false)} /></div>
        </DialogContent>
      </Dialog>

      <div className={cn("mx-auto flex w-full", fullWidth ? "max-w-[1400px]" : "max-w-[1280px]")}>
        {/* Left sidebar */}
        <aside className="sticky top-16 hidden h-[calc(100dvh-4rem)] w-64 shrink-0 overflow-y-auto px-4 py-5 lg:block">
          <SideNav unread={unread} myUsername={me.username} />
        </aside>

        <main id="main" className={cn("min-w-0 flex-1", fullWidth ? "" : "px-3 py-4 pb-24 sm:px-4 lg:px-2 lg:py-5 lg:pb-8", fullWidth && inChat && "pb-0")}>
          {fullWidth ? children : <div className="mx-auto w-full max-w-[640px] lg:max-w-none">{children}</div>}
        </main>

        {/* Right sidebar */}
        {showRail && (
          <aside className="sticky top-16 hidden h-[calc(100dvh-4rem)] w-80 shrink-0 space-y-4 overflow-y-auto px-4 py-5 xl:block">{rightRail}</aside>
        )}
      </div>

      {/* Mobile bottom navigation */}
      {!inChat && (
        <nav aria-label="Primary" className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-border bg-surface/95 backdrop-blur safe-bottom lg:hidden">
          {[
            { href: "/", icon: "home", label: "Home", n: 0 },
            { href: "/explore", icon: "compass", label: "Explore", n: 0 },
            { href: "#create", icon: "", label: "Create", n: 0 },
            { href: "/messages", icon: "message", label: "Messages", n: unread.messages },
            { href: "/notifications", icon: "bell", label: "Alerts", n: unread.notifications },
          ].map((it) =>
            it.href === "#create" ? (
              <button key="create" onClick={() => openComposer()} aria-label="Create post" className="flex flex-col items-center justify-center py-2">
                <span className="flex size-10 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-card"><Pencil className="size-5" /></span>
              </button>
            ) : (
              <Link
                key={it.href}
                href={it.href}
                aria-current={isActive(pathname, it.href) ? "page" : undefined}
                className={cn("relative flex flex-col items-center gap-0.5 py-2.5 text-[11px] font-semibold", isActive(pathname, it.href) ? "text-primary" : "text-muted-foreground")}
              >
                <NavIcon name={it.icon} className="size-6" />
                {it.label}
                {it.n > 0 && <span className="absolute right-[28%] top-1.5 size-2.5 rounded-full bg-accent ring-2 ring-surface" aria-label={`${it.n} unread`} />}
              </Link>
            )
          )}
        </nav>
      )}
    </div>
  );
}

function ShellWithUnread(props: { me: Profile; rightRail: React.ReactNode; children: React.ReactNode }) {
  const unread = useUnread(props.me.id);
  return <Shell {...props} unread={unread} />;
}

export function AppShell({ me, prefs, rightRail, children }: { me: Profile; prefs: Preferences | null; rightRail: React.ReactNode; children: React.ReactNode }) {
  return (
    <ViewerProvider me={me} prefs={prefs}>
      <PresenceProvider userId={me.id} share={prefs?.show_online_status ?? true}>
        <ComposerProvider>
          <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[200] focus:rounded-lg focus:bg-primary focus:px-3 focus:py-2 focus:text-primary-foreground">Skip to content</a>
          <ShellWithUnread me={me} rightRail={rightRail}>{children}</ShellWithUnread>
        </ComposerProvider>
      </PresenceProvider>
    </ViewerProvider>
  );
}
