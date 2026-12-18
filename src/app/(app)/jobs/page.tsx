import { PageHeader } from "@/components/layout/page-header";
import { JobsView } from "./jobs-view";

export default function JobsPage() {
  return (
    <>
      <PageHeader title="Jobs & opportunities" description="Jobs, internships, freelance work and collaborations from organisations and creators." />
      <JobsView />
    </>
  );
}
