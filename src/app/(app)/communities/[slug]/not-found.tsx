import Link from "next/link";
import { Layers } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/states";

export default function CommunityNotFound() {
  return <div className="card"><EmptyState icon={<Layers />} title="Community not found" description="It may have been removed or the address is wrong." action={<Button asChild><Link href="/communities">Browse communities</Link></Button>} /></div>;
}
