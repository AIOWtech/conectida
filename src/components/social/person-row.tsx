import Link from "next/link";
import { Avatar, VerifiedBadge } from "@/components/ui/avatar";
import type { PersonLite } from "@/lib/types";

export function PersonRow({ person, subtitle, action }: { person: PersonLite; subtitle?: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="flex items-center gap-3">
      <Link href={`/profile/${person.username}`} className="flex min-w-0 flex-1 items-center gap-3">
        <Avatar src={person.avatar_url} name={person.display_name} />
        <span className="min-w-0">
          <span className="flex items-center gap-1 truncate text-sm font-semibold">
            <span className="truncate">{person.display_name}</span>
            {person.is_verified && <VerifiedBadge />}
          </span>
          <span className="block truncate text-xs text-muted-foreground">
            {subtitle ?? (person.profession ? person.profession : `@${person.username}`)}
          </span>
        </span>
      </Link>
      {action}
    </div>
  );
}
