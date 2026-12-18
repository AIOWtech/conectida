import Link from "next/link";
import { FileQuestion } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/states";

export default function PostNotFound() {
  return (
    <div className="card">
      <EmptyState icon={<FileQuestion />} title="This post is not available" description="It may have been deleted, or you may not have access to it." action={<Button asChild><Link href="/">Go home</Link></Button>} />
    </div>
  );
}
