import { PageHeader } from "@/components/layout/page-header";
import { CommunitiesView } from "./communities-view";

export default function CommunitiesPage() {
  return (
    <>
      <PageHeader title="Communities" description="Groups built around professions, interests, industries and places." />
      <CommunitiesView />
    </>
  );
}
