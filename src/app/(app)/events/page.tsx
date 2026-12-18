import { PageHeader } from "@/components/layout/page-header";
import { EventsView } from "./events-view";

export default function EventsPage() {
  return (
    <>
      <PageHeader title="Events" description="Discover meetups, talks and gatherings, online and in person." />
      <EventsView />
    </>
  );
}
