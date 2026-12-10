"use client";

import Link from "next/link";
import { FormEvent, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

type Interest = { id: string; name: string; slug: string };
type Field = { id: string; name: string; description: string; interests: Interest[] };

export default function OnboardingPage() {
  const router = useRouter();
  const [fields, setFields] = useState<Field[]>([]);
  const [selected, setSelected] = useState<string[]>([]);
  const [displayName, setDisplayName] = useState("");
  const [username, setUsername] = useState("");
  const [accountType, setAccountType] = useState("personal");
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");

  const interestCount = useMemo(() => selected.length, [selected]);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const supabase = createClient();
        const [{ data: fieldData, error: fieldError }, { data: userData }, { data: profileData }] = await Promise.all([
          supabase.from("fields").select("id,name,description,interests(id,name,slug)").order("name"),
          supabase.auth.getUser(),
          supabase.from("profiles").select("display_name,username,account_type").single(),
        ]);
        if (fieldError) throw fieldError;
        if (!active) return;
        setFields((fieldData ?? []) as Field[]);
        setDisplayName(profileData?.display_name || userData.user?.user_metadata?.display_name || "");
        setUsername(profileData?.username || "");
        setAccountType(profileData?.account_type || "personal");
      } catch (error) {
        if (active) setMessage(error instanceof Error ? error.message : "We couldn't load your interests.");
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => { active = false; };
  }, []);

  function toggleInterest(id: string) {
    setSelected((current) => current.includes(id) ? current.filter((item) => item !== id) : current.length < 8 ? [...current, id] : current);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    if (selected.length < 3) {
      setMessage("Choose at least three interests to help shape your experience.");
      return;
    }
    setBusy(true);
    try {
      const supabase = createClient();
      const { data: userData, error: userError } = await supabase.auth.getUser();
      if (userError || !userData.user) throw new Error("Your session has expired. Please sign in again.");
      const cleanUsername = username.trim().toLowerCase();
      if (!/^[a-z0-9_]{3,24}$/.test(cleanUsername)) {
        throw new Error("Username must be 3–24 characters and use only lowercase letters, numbers, or underscores.");
      }
      const { error: profileError } = await supabase.from("profiles").update({
        display_name: displayName.trim(),
        username: cleanUsername,
        account_type: accountType,
        onboarding_completed: false,
      }).eq("id", userData.user.id);
      if (profileError) throw profileError;

      const { error: clearError } = await supabase.from("profile_interests").delete().eq("profile_id", userData.user.id);
      if (clearError) throw clearError;
      const { error: interestError } = await supabase.from("profile_interests").insert(
        selected.map((interestId) => ({ profile_id: userData.user.id, interest_id: interestId }))
      );
      if (interestError) throw interestError;

      const { error: completeError } = await supabase.from("profiles").update({
        onboarding_completed: true,
      }).eq("id", userData.user.id);
      if (completeError) throw completeError;

      router.replace("/home");
      router.refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "We couldn't save your profile. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  if (loading) return <main className="app-loading">Preparing your Conectida profile…</main>;

  return (
    <main className="onboarding-shell">
      <header className="app-topbar">
        <Link href="/" className="app-brand"><span className="auth-brand-mark"><i /><i /><i /><i /></span> conectida<span>.</span></Link>
        <Link href="/login" className="app-logout">Sign out</Link>
      </header>
      <section className="onboarding-content">
        <div className="auth-kicker">LET’S SET YOU UP</div>
        <h1>Your world starts with what matters to you.</h1>
        <p className="onboarding-lead">A few details help Conectida shape a more relevant experience. You can change these later.</p>
        <form onSubmit={handleSubmit}>
          <div className="onboarding-panel">
            <h2>About you</h2>
            <div className="onboarding-form-grid">
              <div className="onboarding-field"><label htmlFor="display-name">Display name</label><input id="display-name" required minLength={2} maxLength={60} value={displayName} onChange={(event) => setDisplayName(event.target.value)} /></div>
              <div className="onboarding-field"><label htmlFor="username">Username</label><input id="username" required minLength={3} maxLength={24} value={username} onChange={(event) => setUsername(event.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ""))} placeholder="yourname" /><small>3–24 characters · letters, numbers, underscores</small></div>
            </div>
            <label className="onboarding-label">How will you use Conectida?</label>
            <div className="account-type-grid">
              {[
                ["personal", "Personal", "Connect around your interests."],
                ["creator", "Creator", "Share your work and creative projects."],
                ["organisation", "Organisation", "Represent a team or organisation."],
              ].map(([value, title, description]) => (
                <button type="button" key={value} className={accountType === value ? "account-choice selected" : "account-choice"} onClick={() => setAccountType(value)}>
                  <span className="choice-radio" /><strong>{title}</strong><small>{description}</small>
                </button>
              ))}
            </div>
          </div>
          <div className="onboarding-panel">
            <div className="interest-heading"><div><h2>Choose your interests</h2><p>Select at least 3 and up to 8.</p></div><span>{interestCount}/8 selected</span></div>
            <div className="interest-field-grid">
              {fields.map((field) => (
                <section className="interest-field" key={field.id}>
                  <h3>{field.name}</h3>
                  <p>{field.description}</p>
                  <div className="interest-chip-list">
                    {field.interests.map((interest) => (
                      <button type="button" key={interest.id} onClick={() => toggleInterest(interest.id)} className={selected.includes(interest.id) ? "interest-chip active" : "interest-chip"} aria-pressed={selected.includes(interest.id)}>{interest.name}</button>
                    ))}
                  </div>
                </section>
              ))}
            </div>
          </div>
          {message && <p className="onboarding-error" role="alert">{message}</p>}
          <button className="onboarding-submit" type="submit" disabled={busy}>{busy ? "Saving your profile…" : "Finish setup"} <span>↗</span></button>
        </form>
      </section>
    </main>
  );
}
