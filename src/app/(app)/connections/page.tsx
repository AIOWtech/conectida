import { PageHeader } from "@/components/layout/page-header";
import { ConnectionsView } from "./connections-view";

export default function ConnectionsPage() {
  return (
    <>
      <PageHeader title="Connections" description="Grow your network: requests, people you know and people to discover." />
      <ConnectionsView />
    </>
  );
}
