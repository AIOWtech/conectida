import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { fetchPostById } from "@/lib/data/posts";
import { PostCard } from "@/components/feed/post-card";
import { SummariseButton } from "./summarise-button";

export default async function PostPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const post = await fetchPostById(supabase, user!.id, id);
  if (!post) notFound();
  return (
    <div className="space-y-3">
      <Link href="/" className="inline-flex items-center gap-1.5 text-sm font-semibold text-muted-foreground hover:text-foreground"><ArrowLeft className="size-4" /> Back to home</Link>
      <PostCard post={post} defaultOpen />
      {post.comment_count > 0 && <SummariseButton postId={post.id} />}
    </div>
  );
}
