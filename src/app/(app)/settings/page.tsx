import { PageHeader } from "@/components/layout/page-header";
import { SettingsView } from "@/components/settings/settings-view";

export default async function SettingsPage({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const { tab } = await searchParams;
  return (
    <div className="mx-auto w-full max-w-3xl px-3 py-4 pb-24 sm:px-4 lg:pb-8">
      <PageHeader title="Settings" description="Manage your account, privacy, notifications and appearance." />
      <SettingsView initialTab={tab} />
    </div>
  );
}
