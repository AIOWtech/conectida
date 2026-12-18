import { Bookmark } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { PageHeader } from "@/components/layout/page-header";
import { EmptyState } from "@/components/ui/states";
import { Feed } from "@/components/feed/feed";
import { SavedOpportunities } from "./saved-opportunities";

export default async function SavedPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return (
    <div className="space-y-4">
      <PageHeader title="Saved" description="Posts and opportunities you bookmarked. Only you can see this." />
      <Feed query={{ savedBy: user!.id }} empty={<EmptyState icon={<Bookmark />} title="No saved posts" description="Tap the bookmark on any post to keep it here." />} />
      <SavedOpportunities />
    </div>
  );
}
