import { Logo } from "@/components/logo";

export default function SetupPage() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-xl flex-col justify-center px-6 py-12">
      <Logo className="mb-8" />
      <h1 className="text-2xl font-extrabold tracking-tight">Connect your Supabase project</h1>
      <p className="mt-2 text-muted-foreground">Conectida needs your Supabase credentials before it can start. This page disappears once they are set.</p>
      <ol className="mt-6 list-decimal space-y-3 pl-5 text-sm">
        <li>Run <code className="rounded bg-muted px-1.5 py-0.5">supabase/schema.sql</code> in the Supabase SQL editor.</li>
        <li>Copy <code className="rounded bg-muted px-1.5 py-0.5">.env.example</code> to <code className="rounded bg-muted px-1.5 py-0.5">.env.local</code> and fill in <code className="rounded bg-muted px-1.5 py-0.5">NEXT_PUBLIC_SUPABASE_URL</code> and <code className="rounded bg-muted px-1.5 py-0.5">NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY</code> from Project Settings, then API.</li>
        <li>In Supabase Authentication, URL configuration, add your site URL and <code className="rounded bg-muted px-1.5 py-0.5">/auth/callback</code> to the redirect URLs.</li>
        <li>Restart the dev server.</li>
      </ol>
    </main>
  );
}
