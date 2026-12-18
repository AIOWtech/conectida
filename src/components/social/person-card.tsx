import Link from "next/link";
import { Avatar, VerifiedBadge } from "@/components/ui/avatar";
import type { PersonLite } from "@/lib/types";

const TYPE_LABEL = { personal: "Member", creator: "Creator", organisation: "Organisation" } as const;

/** Grid card used in discovery and connection lists. */
export function PersonCard({ person, note, action }: { person: PersonLite; note?: string; action?: React.ReactNode }) {
  return (
    <div className="card flex flex-col items-center gap-3 p-4 text-center">
      <Link href={`/profile/${person.username}`} className="flex flex-col items-center gap-2">
        <Avatar src={person.avatar_url} name={person.display_name} size="xl" />
        <span className="flex max-w-full items-center justify-center gap-1 text-sm font-bold">
          <span className="truncate">{person.display_name}</span>
          {person.is_verified && <VerifiedBadge />}
        </span>
        <span className="-mt-1.5 block max-w-full truncate text-xs text-muted-foreground">@{person.username}</span>
      </Link>
      <p className="line-clamp-2 min-h-8 text-xs text-muted-foreground">{person.profession || TYPE_LABEL[person.account_type]}</p>
      {note && <p className="text-xs font-medium text-primary">{note}</p>}
      {action}
    </div>
  );
}
