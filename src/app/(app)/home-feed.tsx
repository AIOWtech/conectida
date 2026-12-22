"use client";

import { useEffect, useState } from "react";
import { Compass, Users } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { EmptyState } from "@/components/ui/states";
import { Feed } from "@/components/feed/feed";
import { POST_PUBLISHED_EVENT } from "@/components/feed/create-post-dialog";
import { QuickComposer } from "@/components/feed/quick-composer";
import { StoriesBar } from "@/components/stories/stories-bar";

type Tab = "for-you" | "following" | "communities" | "trending";

const EMPTY: Record<Tab, React.ReactNode> = {
  "for-you": <EmptyState icon={<Compass />} title="Your feed is empty" description="Follow people and join communities, or share the first post yourself." action={<Button asChild><Link href="/explore">Explore Conectida</Link></Button>} />,
  following: <EmptyState icon={<Users />} title="No posts from people you follow" description="Follow people to see their posts here." action={<Button asChild><Link href="/connections">Find people</Link></Button>} />,
  communities: <EmptyState icon={<Users />} title="No community posts yet" description="Join a community to see its discussions here." action={<Button asChild><Link href="/communities">Browse communities</Link></Button>} />,
  trending: <EmptyState icon={<Compass />} title="Nothing is trending yet" description="Posts with the most engagement from the last two weeks show up here." />,
};

export function HomeFeed() {
  const [tab, setTab] = useState<Tab>("for-you");
  const [refresh, setRefresh] = useState(0);
  const [sort, setSort] = useState<"recent" | "top">("recent");

  useEffect(() => {
    const on = () => setRefresh((n) => n + 1);
    window.addEventListener(POST_PUBLISHED_EVENT, on);
    return () => window.removeEventListener(POST_PUBLISHED_EVENT, on);
  }, []);

  return (
    <div className="space-y-3">
      <StoriesBar />
      <QuickComposer />
      <Tabs value={tab} onValueChange={(v) => setTab(v as Tab)}>
        <TabsList className="card rounded-b-none border-b-0 px-1" aria-label="Feed categories">
          <TabsTrigger value="for-you">For You</TabsTrigger>
          <TabsTrigger value="following">Following</TabsTrigger>
          <TabsTrigger value="communities">Communities</TabsTrigger>
          <TabsTrigger value="trending">Trending</TabsTrigger>
        </TabsList>
      </Tabs>
      <div className="flex items-center justify-between gap-3 px-1">
        <p className="text-xs text-muted-foreground">Choose how your feed is ranked.</p>
        {tab === "for-you" && (
          <label className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
            Sort
            <Select aria-label="Sort your For You feed" value={sort} onChange={(e) => setSort(e.target.value as "recent" | "top")} className="h-9 w-36">
              <option value="recent">Most recent</option>
              <option value="top">Top engagement</option>
            </Select>
          </label>
        )}
      </div>
      <Feed key={`${tab}-${sort}`} query={{ tab, ...(tab === "for-you" && sort === "top" ? { sort: "top" as const } : {}) }} empty={EMPTY[tab]} refreshKey={refresh} />
    </div>
  );
}
