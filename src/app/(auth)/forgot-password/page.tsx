"use client";

import { useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { FieldError, Input, Label } from "@/components/ui/input";
import { getBrowserClient } from "@/lib/supabase/client";
import { emailSchema } from "@/lib/validation";

export default function ForgotPasswordPage() {
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const parsed = emailSchema.safeParse(new FormData(e.currentTarget).get("email"));
    if (!parsed.success) return setError(parsed.error.issues[0].message);
    setLoading(true);
    const { error } = await getBrowserClient().auth.resetPasswordForEmail(parsed.data, {
      redirectTo: `${window.location.origin}/auth/callback?next=/reset-password`,
    });
    setLoading(false);
    if (error) return setError(error.message);
    setDone(true);
  }

  return (
    <>
      <h2 className="text-2xl font-extrabold tracking-tight">Reset your password</h2>
      <p className="mt-1.5 text-sm text-muted-foreground">Enter your email and we will send you a reset link.</p>
      {done ? (
        <p role="status" className="mt-6 rounded-xl bg-primary/10 px-4 py-3 text-sm text-primary">
          If an account exists for that address, a reset link is on its way.
        </p>
      ) : (
        <form onSubmit={onSubmit} className="mt-6 space-y-4" noValidate>
          <div>
            <Label htmlFor="email">Email</Label>
            <Input id="email" name="email" type="email" autoComplete="email" required />
          </div>
          <FieldError message={error} />
          <Button type="submit" className="w-full" size="lg" loading={loading}>Send reset link</Button>
        </form>
      )}
      <p className="mt-6 text-center text-sm">
        <Link href="/sign-in" className="font-semibold text-primary hover:underline">Back to sign in</Link>
      </p>
    </>
  );
}
