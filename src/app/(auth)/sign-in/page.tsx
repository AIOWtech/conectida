"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { FieldError, Input, Label } from "@/components/ui/input";
import { getBrowserClient } from "@/lib/supabase/client";
import { firstError, signInSchema } from "@/lib/validation";

function SignInForm() {
  const router = useRouter();
  const params = useSearchParams();
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const notice = params.get("notice");

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const form = new FormData(e.currentTarget);
    const parsed = signInSchema.safeParse({ email: form.get("email"), password: form.get("password") });
    if (!parsed.success) return setError(firstError(parsed.error));
    setLoading(true);
    const supabase = getBrowserClient();
    const { data, error } = await supabase.auth.signInWithPassword(parsed.data);
    if (error || !data.user) {
      setLoading(false);
      return setError(error?.message === "Email not confirmed" ? "Please verify your email first. Check your inbox for the link." : "Incorrect email or password.");
    }
    // Signing in reactivates a deactivated account.
    await supabase.from("profiles").update({ deactivated_at: null }).eq("id", data.user.id).not("deactivated_at", "is", null);
    const next = params.get("next");
    router.replace(next && next.startsWith("/") && !next.startsWith("//") ? next : "/");
    router.refresh();
  }

  return (
    <>
      <h2 className="text-2xl font-extrabold tracking-tight">Welcome back</h2>
      <p className="mt-1.5 text-sm text-muted-foreground">Sign in to continue to Conectida.</p>
      {notice === "password-updated" && <p role="status" className="mt-4 rounded-xl bg-primary/10 px-3 py-2 text-sm text-primary">Password updated. Sign in with your new password.</p>}
      {notice === "deactivated" && <p role="status" className="mt-4 rounded-xl bg-muted px-3 py-2 text-sm">Your account is deactivated. Signing in again will reactivate it.</p>}
      <form onSubmit={onSubmit} className="mt-6 space-y-4" noValidate>
        <div>
          <Label htmlFor="email">Email</Label>
          <Input id="email" name="email" type="email" autoComplete="email" required />
        </div>
        <div>
          <div className="flex items-center justify-between">
            <Label htmlFor="password">Password</Label>
            <Link href="/forgot-password" className="mb-1.5 text-sm font-medium text-primary hover:underline">Forgot password?</Link>
          </div>
          <Input id="password" name="password" type="password" autoComplete="current-password" required />
        </div>
        <FieldError message={error} />
        <Button type="submit" className="w-full" size="lg" loading={loading}>Sign in</Button>
      </form>
      <p className="mt-6 text-center text-sm text-muted-foreground">
        New to Conectida? <Link href="/sign-up" className="font-semibold text-primary hover:underline">Create an account</Link>
      </p>
    </>
  );
}

export default function SignInPage() {
  return (
    <Suspense>
      <SignInForm />
    </Suspense>
  );
}
