import Link from "next/link";

export default function CheckEmailPage() {
  return (
    <div className="auth-card auth-success">
      <div className="auth-success-icon">✉</div>
      <div className="auth-kicker">ONE MORE STEP</div>
      <h1>Check your inbox.</h1>
      <p className="auth-intro">We’ve sent a confirmation link to your email address. Open it to verify your email and continue setting up your Conectida profile.</p>
      <Link className="auth-submit auth-submit-link" href="/login">Continue to sign in <span>↗</span></Link>
      <p className="auth-small-note">If you don’t see the message, check your spam or junk folder.</p>
    </div>
  );
}
