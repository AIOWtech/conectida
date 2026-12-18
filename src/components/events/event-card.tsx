import Link from "next/link";
import { Globe, MapPin } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import type { EventItem } from "@/lib/types";

export function EventCard({ event, going }: { event: EventItem & { going_count?: number }; going?: boolean }) {
  const d = new Date(event.starts_at);
  return (
    <Link href={`/events/${event.id}`} className="card flex gap-4 p-4 transition-shadow hover:shadow-pop">
      <div className="flex size-16 shrink-0 flex-col items-center justify-center rounded-xl bg-primary/10 text-primary" aria-hidden>
        <span className="text-xs font-bold uppercase">{d.toLocaleDateString(undefined, { month: "short" })}</span>
        <span className="text-2xl font-extrabold leading-none">{d.getDate()}</span>
      </div>
      <div className="min-w-0 flex-1">
        <h3 className="truncate font-bold">{event.title}</h3>
        <p className="text-sm text-muted-foreground">{d.toLocaleString(undefined, { weekday: "long", hour: "numeric", minute: "2-digit" })}</p>
        <p className="mt-1 flex items-center gap-1.5 text-sm text-muted-foreground">
          {event.is_online ? <><Globe className="size-3.5" />Online</> : <><MapPin className="size-3.5" />{event.location || "Location to be announced"}</>}
        </p>
        <div className="mt-2 flex items-center gap-2 text-xs text-muted-foreground">
          {event.host && <><Avatar src={event.host.avatar_url} name={event.host.display_name} size="xs" />Hosted by {event.host.display_name}</>}
          {going && <span className="rounded-full bg-accent/20 px-2 py-0.5 font-semibold text-accent-foreground dark:text-accent">You&apos;re going</span>}
        </div>
      </div>
    </Link>
  );
}
