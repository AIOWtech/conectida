import type { ReactNode } from "react";
import "../auth.css";
import "../conectida-theme.css";
import MemberExperience from "./member-experience";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export default async function AppLayout({ children }: { children: ReactNode }) {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();

  if (error || !data?.claims) redirect("/login");

  return <MemberExperience>{children}</MemberExperience>;
}
