"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function ResetPasswordPage() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (password !== confirm) {
      setMessage("The passwords do not match.");
      return;
    }
    setBusy(true);
    setMessage("");
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.updateUser({ password });
      if (error) throw error;
      setMessage("Your password has been updated. You can now sign in.");
      window.setTimeout(() => router.replace("/login"), 1200);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "We couldn't update your password. Request a new reset link and try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth-card">
      <div className="auth-kicker">SECURE YOUR ACCOUNT</div>
      <h1>Choose a new password.</h1>
      <p className="auth-intro">Use at least 8 characters for your new password.</p>
      <form className="auth-form" onSubmit={handleSubmit}>
        <label htmlFor="password">New password</label>
        <input id="password" type="password" required minLength={8} autoComplete="new-password" value={password} onChange={(event) => setPassword(event.target.value)} />
        <label htmlFor="confirm">Confirm new password</label>
        <input id="confirm" type="password" required minLength={8} autoComplete="new-password" value={confirm} onChange={(event) => setConfirm(event.target.value)} />
        {message && <p className="auth-message" role="status">{message}</p>}
        <button className="auth-submit" disabled={busy}>{busy ? "Updating…" : "Update password"} <span>↗</span></button>
      </form>
      <p className="auth-switch"><Link href="/login">Return to sign in</Link></p>
    </div>
  );
}
