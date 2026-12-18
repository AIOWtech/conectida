import Link from "next/link";
import { Compass } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/states";

export default function NotFound() {
  return <div className="card"><EmptyState icon={<Compass />} title="Page not found" description="The page you are looking for does not exist." action={<Button asChild><Link href="/">Go home</Link></Button>} /></div>;
}
