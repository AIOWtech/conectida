"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { FieldError, Input, Label } from "@/components/ui/input";

export function SupportContact() {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true); setError(null);
    try {
      const response = await fetch("/api/support/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, message }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Unable to send your message.");
      setSent(true);
      setName(""); setEmail(""); setMessage("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to send your message.");
    } finally { setBusy(false); }
  }

  return (
    <Dialog open={open} onOpenChange={(value) => { setOpen(value); if (!value) { setSent(false); setError(null); } }}>
      <p className="mt-7 text-center text-sm text-muted-foreground">
        Having issues,{" "}
        <DialogTrigger asChild><button type="button" className="font-semibold text-primary underline-offset-4 hover:underline">contact us</button></DialogTrigger>
        {" "}at <span className="font-semibold text-foreground">aiowtechs@gmail.com</span>
      </p>
      <DialogContent>
        <DialogTitle>Contact Conectida support</DialogTitle>
        {sent ? (
          <div className="space-y-3 py-3"><p className="text-sm text-muted-foreground" role="status">Your message has been sent to the Conectida support team. We’ll get back to you by email.</p><Button className="w-full" onClick={() => setOpen(false)}>Close</Button></div>
        ) : (
          <form onSubmit={submit} className="space-y-3">
            <div><Label htmlFor="support-name">Your name</Label><Input id="support-name" value={name} onChange={(e) => setName(e.target.value)} required maxLength={100} /></div>
            <div><Label htmlFor="support-email">Your email</Label><Input id="support-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required maxLength={254} /></div>
            <div><Label htmlFor="support-message">How can we help?</Label><textarea id="support-message" value={message} onChange={(e) => setMessage(e.target.value)} required minLength={10} maxLength={4000} rows={5} className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-primary" /></div>
            <FieldError message={error} />
            <Button type="submit" className="w-full" loading={busy} disabled={!name.trim() || !email.trim() || message.trim().length < 10}>Send message</Button>
            <p className="text-xs text-muted-foreground">Your message is sent securely through Conectida. Your email app will not open.</p>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
