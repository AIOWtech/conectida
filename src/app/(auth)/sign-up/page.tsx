"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { MailCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FieldError, Input, Label } from "@/components/ui/input";
import { getBrowserClient } from "@/lib/supabase/client";
import { firstError, signUpSchema } from "@/lib/validation";

export default function SignUpPage() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [resent, setResent] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const form = new FormData(e.currentTarget);
    const parsed = signUpSchema.safeParse({
      displayName: form.get("displayName"),
      email: form.get("email"),
      password: form.get("password"),
    });
    if (!parsed.success) return setError(firstError(parsed.error));
    setLoading(true);
    const supabase = getBrowserClient();
    const { data, error } = await supabase.auth.signUp({
      email: parsed.data.email,
      password: parsed.data.password,
      options: {
        data: { display_name: parsed.data.displayName },
        emailRedirectTo: `${window.location.origin}/auth/callback?next=/onboarding`,
      },
    });
    setLoading(false);
    if (error) return setError(error.message);
    // Email confirmation off in Supabase: a session exists straight away.
    if (data.session) {
      router.replace("/onboarding");
      router.refresh();
      return;
    }
    setSentTo(parsed.data.email);
  }

  async function resend() {
    if (!sentTo) return;
    const { error } = await getBrowserClient().auth.resend({
      type: "signup",
      email: sentTo,
      options: { emailRedirectTo: `${window.location.origin}/auth/callback?next=/onboarding` },
    });
    if (error) setError(error.message);
    else setResent(true);
  }

  if (sentTo) {
    return (
      <div className="text-center">
        <div className="mx-auto mb-4 flex size-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
          <MailCheck className="size-7" />
        </div>
        <h2 className="text-2xl font-extrabold tracking-tight">Verify your email</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          We sent a confirmation link to <span className="font-semibold text-foreground">{sentTo}</span>. Open it to finish creating your account.
        </p>
        <Button variant="outline" className="mt-6 w-full" onClick={resend} disabled={resent}>
          {resent ? "Email sent again" : "Resend email"}
        </Button>
        <FieldError message={error} />
        <p className="mt-6 text-sm text-muted-foreground">
          Wrong address? <button className="font-semibold text-primary hover:underline" onClick={() => setSentTo(null)}>Start over</button>
        </p>
      </div>
    );
  }

  return (
    <>
      <h2 className="text-2xl font-extrabold tracking-tight">Create your account</h2>
      <p className="mt-1.5 text-sm text-muted-foreground">Join a global network of people and communities.</p>
      <form onSubmit={onSubmit} className="mt-6 space-y-4" noValidate>
        <div>
          <Label htmlFor="displayName">Name</Label>
          <Input id="displayName" name="displayName" autoComplete="name" required />
        </div>
        <div>
          <Label htmlFor="email">Email</Label>
          <Input id="email" name="email" type="email" autoComplete="email" required />
        </div>
        <div>
          <Label htmlFor="password">Password</Label>
          <Input id="password" name="password" type="password" autoComplete="new-password" required />
          <p className="mt-1.5 text-xs text-muted-foreground">At least 8 characters with a letter and a number.</p>
        </div>
        <FieldError message={error} />
        <Button type="submit" className="w-full" size="lg" loading={loading}>Create account</Button>
      </form>
      <p className="mt-6 text-center text-sm text-muted-foreground">
        Already have an account? <Link href="/sign-in" className="font-semibold text-primary hover:underline">Sign in</Link>
      </p>
    </>
  );
}
