import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { RightRail, RightRailSkeleton } from "@/components/layout/right-rail";
import { createClient } from "@/lib/supabase/server";
import type { Preferences } from "@/hooks/use-viewer";
import type { Profile } from "@/lib/types";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/sign-in");

  const [{ data: profile }, { data: prefs }] = await Promise.all([
    supabase.from("profiles").select("*").eq("id", user.id).single<Profile>(),
    supabase.from("user_preferences").select("*").eq("user_id", user.id).maybeSingle<Preferences>(),
  ]);
  if (!profile) redirect("/sign-in");
  if (!profile.onboarded) redirect("/onboarding");
  // Signing back in reactivates a deactivated account.
  if ((profile as Profile & { deactivated_at?: string | null }).deactivated_at) {
    await supabase.from("profiles").update({ deactivated_at: null }).eq("id", user.id);
  }

  return (
    <AppShell
      me={profile}
      prefs={prefs}
      rightRail={
        <Suspense fallback={<RightRailSkeleton />}>
          <RightRail />
        </Suspense>
      }
    >
      {children}
    </AppShell>
  );
}
