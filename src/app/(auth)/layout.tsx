import type { ReactNode } from "react";
import Link from "next/link";
import "../auth.css";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <main className="auth-shell">
      <header className="auth-header">
        <Link className="auth-brand" href="/" aria-label="Conectida home">
          <span className="auth-brand-mark"><i /><i /><i /><i /></span>
          <span>conectida<span>.</span></span>
        </Link>
        <Link className="auth-back" href="/">Back to home</Link>
      </header>
      <section className="auth-content">{children}</section>
      <footer className="auth-footer">AIOWtech · One world. Different fields. Connected people.</footer>
    </main>
  );
}
