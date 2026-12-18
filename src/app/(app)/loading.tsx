import { PostSkeleton } from "@/components/ui/states";

export default function Loading() {
  return <div className="space-y-3" aria-busy="true">{[0, 1, 2].map((i) => <PostSkeleton key={i} />)}</div>;
}
