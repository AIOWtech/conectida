"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { FieldError, Input, Label } from "@/components/ui/input";
import { getBrowserClient } from "@/lib/supabase/client";
import { passwordSchema } from "@/lib/validation";

export default function ResetPasswordPage() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const form = new FormData(e.currentTarget);
    if (form.get("password") !== form.get("confirm")) return setError("The passwords do not match.");
    const parsed = passwordSchema.safeParse(form.get("password"));
    if (!parsed.success) return setError(parsed.error.issues[0].message);
    setLoading(true);
    const supabase = getBrowserClient();
    const { error } = await supabase.auth.updateUser({ password: parsed.data });
    if (error) {
      setLoading(false);
      return setError(error.message.includes("session") ? "This reset link has expired. Request a new one." : error.message);
    }
    await supabase.auth.signOut();
    router.replace("/sign-in?notice=password-updated");
  }

  return (
    <>
      <h2 className="text-2xl font-extrabold tracking-tight">Choose a new password</h2>
      <form onSubmit={onSubmit} className="mt-6 space-y-4" noValidate>
        <div>
          <Label htmlFor="password">New password</Label>
          <Input id="password" name="password" type="password" autoComplete="new-password" required />
        </div>
        <div>
          <Label htmlFor="confirm">Confirm password</Label>
          <Input id="confirm" name="confirm" type="password" autoComplete="new-password" required />
        </div>
        <FieldError message={error} />
        <Button type="submit" className="w-full" size="lg" loading={loading}>Update password</Button>
      </form>
    </>
  );
}
