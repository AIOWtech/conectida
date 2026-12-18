import Link from "next/link";
import { Briefcase } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/states";

export default function JobNotFound() {
  return <div className="card"><EmptyState icon={<Briefcase />} title="Opportunity not found" description="It may have been closed or removed." action={<Button asChild><Link href="/jobs">Browse opportunities</Link></Button>} /></div>;
}
