"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

const primaryItems = [
  { href: "/home", label: "Home", icon: "⌂" },
  { href: "/search", label: "Explore", icon: "⌕" },
  { href: "/messages", label: "Messages", icon: "▤" },
  { href: "/notifications", label: "Notifications", icon: "♧" },
  { href: "/communities", label: "Communities", icon: "◫" },
  { href: "/events", label: "Events", icon: "▦" },
];
const secondaryItems = [
  { href: "/connections", label: "Connections", icon: "♧" },
  { href: "/saved", label: "Saved", icon: "▱" },
  { href: "/profile", label: "Profile", icon: "◉" },
];

function isActive(pathname: string, href: string) {
  return href === "/home" ? pathname === "/home" : pathname === href || pathname.startsWith(href + "/");
}

function NavLink({ href, label, icon, active }: { href: string; label: string; icon: string; active: boolean }) {
  return (
    <Link href={href} className={`ig-nav-link${active ? " is-active" : ""}`} aria-current={active ? "page" : undefined}>
      <span className="ig-nav-icon" aria-hidden="true">{icon}</span>
      <span>{label}</span>
    </Link>
  );
}

export default function MemberExperience({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const onHome = pathname === "/home";
  return (
    <div className="ig-app">
      <aside className="ig-sidebar">
        <Link href="/home" className="ig-wordmark" aria-label="Conectida home">
          <span className="ig-logo-symbol"><i /><i /><i /><i /></span>
          <span>conectida</span>
        </Link>
        <nav className="ig-navigation" aria-label="Main navigation">
          {primaryItems.map((item) => <NavLink key={item.href} {...item} active={isActive(pathname, item.href)} />)}
          <Link href="/home#create-post" className="ig-nav-link ig-create-link">
            <span className="ig-nav-icon" aria-hidden="true">＋</span><span>Create</span>
          </Link>
          <div className="ig-nav-divider" />
          {secondaryItems.map((item) => <NavLink key={item.href} {...item} active={isActive(pathname, item.href)} />)}
        </nav>
        <div className="ig-sidebar-bottom">
          <Link href="/profile" className="ig-mini-profile">
            <span className="ig-avatar-placeholder">C</span>
            <span><strong>Your profile</strong><small>Account and settings</small></span>
          </Link>
          <form action="/auth/signout" method="post">
            <button type="submit" className="ig-logout">↗ <span>Sign out</span></button>
          </form>
        </div>
      </aside>

      <header className="ig-mobile-header">
        <Link href="/home" className="ig-wordmark">
          <span className="ig-logo-symbol"><i /><i /><i /><i /></span><span>conectida</span>
        </Link>
        <Link href="/search" className="ig-mobile-search" aria-label="Search">⌕</Link>
      </header>

      <div className={`ig-main-area${onHome ? " is-feed-page" : ""}`}>
        <div className="ig-page-content">{children}</div>
      </div>

      <nav className="ig-mobile-tabs" aria-label="Mobile navigation">
        <Link href="/home" className={isActive(pathname, "/home") ? "is-active" : ""}><span>⌂</span><small>Home</small></Link>
        <Link href="/search" className={isActive(pathname, "/search") ? "is-active" : ""}><span>⌕</span><small>Explore</small></Link>
        <Link href="/home#create-post" aria-label="Create a post"><span className="ig-mobile-create">＋</span><small>Create</small></Link>
        <Link href="/messages" className={isActive(pathname, "/messages") ? "is-active" : ""}><span>▤</span><small>Inbox</small></Link>
        <Link href="/profile" className={isActive(pathname, "/profile") ? "is-active" : ""}><span>◉</span><small>Profile</small></Link>
      </nav>
    </div>
  );
}
