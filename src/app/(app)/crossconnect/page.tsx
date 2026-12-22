import Link from "next/link";
import { ArrowRightLeft, Building2, Compass, UserRound, Users } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { PageHeader } from "@/components/layout/page-header";
import { PersonCard } from "@/components/social/person-card";
import { FollowButton } from "@/components/social/follow-button";
import { ConnectButton } from "@/components/social/connect-button";
import { EmptyState } from "@/components/ui/states";
import type { PersonLite, Profile } from "@/lib/types";

const TYPES = [
  { value: "personal", label: "People", icon: UserRound, description: "Meet people with shared interests and goals." },
  { value: "creator", label: "Creators", icon: Compass, description: "Discover educators, artists, developers and makers." },
  { value: "organisation", label: "Organisations", icon: Building2, description: "Find teams, institutions and communities." },
] as const;

export default async function CrossConnectPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;
  const [{ data: profile }, { data: suggestions }, { count: followers }, { count: following }, { count: connections }] = await Promise.all([
    supabase.from("profiles").select("*").eq("id", user.id).single<Profile>(),
    supabase.rpc("suggested_people", { lim: 30 }),
    supabase.from("follows").select("follower_id", { count: "exact", head: true }).eq("following_id", user.id),
    supabase.from("follows").select("following_id", { count: "exact", head: true }).eq("follower_id", user.id),
    supabase.from("connections").select("id", { count: "exact", head: true }).eq("status", "accepted").or(`requester_id.eq.${user.id},addressee_id.eq.${user.id}`),
  ]);
  const people = (suggestions ?? []) as (PersonLite & { mutual_count: number })[];
  const typeLabel = TYPES.find((t) => t.value === profile?.account_type)?.label ?? "People";
  return (
    <div className="space-y-5">
      <PageHeader title="CrossConnect" description="One identity. Multiple sides of your world. Connect your personal, creative and professional networks." />
      {profile && <section className="card p-4 sm:p-5"><div className="flex flex-col gap-4 sm:flex-row sm:items-center"><div className="min-w-0 flex-1"><p className="text-xs font-semibold uppercase tracking-wide text-primary">{typeLabel} identity</p><h2 className="mt-1 text-xl font-bold">{profile.display_name}</h2><p className="text-sm text-muted-foreground">@{profile.username}{profile.profession ? ` · ${profile.profession}` : ""}</p>{profile.bio && <p className="mt-2 max-w-2xl text-sm">{profile.bio}</p>}<div className="mt-3 flex flex-wrap gap-2">{(profile.interests ?? []).slice(0,8).map((x) => <span key={x} className="rounded-full bg-muted px-2.5 py-1 text-xs">{x}</span>)}</div></div><Link href={`/profile/${profile.username}`} className="inline-flex items-center gap-2 text-sm font-semibold text-primary">View identity <ArrowRightLeft className="size-4" /></Link></div><div className="mt-4 grid grid-cols-3 gap-2 border-t border-border pt-4 text-center"><div><p className="text-lg font-bold">{followers ?? 0}</p><p className="text-xs text-muted-foreground">Followers</p></div><div><p className="text-lg font-bold">{following ?? 0}</p><p className="text-xs text-muted-foreground">Following</p></div><div><p className="text-lg font-bold">{connections ?? 0}</p><p className="text-xs text-muted-foreground">Connections</p></div></div></section>}
      {TYPES.map((type) => {
        const Icon = type.icon;
        const list = people.filter((p) => p.account_type === type.value);
        return <section key={type.value} className="space-y-3"><div className="flex items-center gap-2"><Icon className="size-5 text-primary" /><div><h2 className="font-semibold">{type.label}</h2><p className="text-xs text-muted-foreground">{type.description}</p></div></div>{list.length ? <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">{list.slice(0,9).map((p) => <PersonCard key={p.id} person={p} note={p.mutual_count ? `${p.mutual_count} mutual connections` : p.profession ?? undefined} action={<div className="flex gap-2"><FollowButton userId={p.id} initialFollowing={false} />{p.account_type !== "organisation" && <ConnectButton userId={p.id} initial="none" />}</div>} />)}</div> : <div className="card"><EmptyState icon={<Users />} title={`No ${type.label.toLowerCase()} suggestions yet`} description="Check back as more people and organisations join Conectida." /></div>}</section>;
      })}
    </div>
  );
}
