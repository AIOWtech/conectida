import Link from "next/link";
import { UserX } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/states";

export default function ProfileNotFound() {
  return (
    <div className="card">
      <EmptyState icon={<UserX />} title="Profile not found" description="This account does not exist or is not available to you." action={<Button asChild><Link href="/explore">Explore people</Link></Button>} />
    </div>
  );
}
