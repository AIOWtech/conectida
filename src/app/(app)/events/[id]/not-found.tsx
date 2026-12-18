import Link from "next/link";
import { Calendar } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/states";

export default function EventNotFound() {
  return <div className="card"><EmptyState icon={<Calendar />} title="Event not found" description="It may have been cancelled or deleted." action={<Button asChild><Link href="/events">Browse events</Link></Button>} /></div>;
}
