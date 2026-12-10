"use client";

import { useEffect, useState } from "react";

const fields = [
  { name: "Technology", detail: "Build what comes next", icon: "⌘", tone: "violet", count: "Ideas in motion" },
  { name: "Science", detail: "Ask bigger questions", icon: "✳", tone: "blue", count: "Curiosity lives here" },
  { name: "Creative arts", detail: "Make something matter", icon: "✺", tone: "orange", count: "Create without limits" },
  { name: "Business", detail: "Turn ideas into impact", icon: "↗", tone: "green", count: "Find your people" },
  { name: "Education", detail: "Learn out loud", icon: "⌑", tone: "pink", count: "Knowledge connects us" },
  { name: "Sports", detail: "Share the passion", icon: "◉", tone: "yellow", count: "Every game has a story" },
];

const principles = [
  { number: "01", title: "One identity", text: "A single place to represent who you are, what you care about, and the work you want to share." },
  { number: "02", title: "Many worlds", text: "Move between fields and communities without starting over or splitting yourself across platforms." },
  { number: "03", title: "Unexpected connections", text: "Meet people outside your usual circle. Different perspectives can create remarkable things." },
];

function BrandMark() {
  return (
    <span className="brand-mark" aria-hidden="true">
      <span />
      <span />
      <span />
      <span />
    </span>
  );
}

export default function HomePage() {
  const [theme, setTheme] = useState<"dark" | "light">("dark");

  useEffect(() => {
    const saved = window.localStorage.getItem("conectida-theme");
    const preferred = window.matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark";
    const initial = saved === "light" || saved === "dark" ? saved : preferred;
    setTheme(initial);
    document.documentElement.dataset.theme = initial;
  }, []);

  function toggleTheme() {
    const next = theme === "dark" ? "light" : "dark";
    setTheme(next);
    document.documentElement.dataset.theme = next;
    window.localStorage.setItem("conectida-theme", next);
  }

  return (
    <main className="site-shell">
      <header className="topbar">
        <a className="brand" href="#top" aria-label="Conectida home">
          <BrandMark />
          <span>conectida<span className="brand-period">.</span></span>
        </a>
        <nav className="desktop-nav" aria-label="Main navigation">
          <a href="#fields">Explore fields</a>
          <a href="#how-it-works">Our idea</a>
          <a href="#crossconnect">CrossConnect</a>
        </nav>
        <div className="topbar-actions">
          <button className="theme-toggle" onClick={toggleTheme} aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} theme`} title="Toggle theme">
            {theme === "dark" ? "☼" : "☾"}
          </button>
          <a className="auth-nav-link" href="/login">Log in</a><a className="top-cta" href="/signup">Join Conectida <span aria-hidden="true">↗</span></a>
        </div>
      </header>

      <section className="hero" id="top">
        <div className="hero-copy">
          <div className="eyebrow"><span className="status-dot" /> A new kind of global network</div>
          <h1>Different worlds.<br /><span>One connection.</span></h1>
          <p className="hero-description">
            Your interests don’t fit into one box. Your network shouldn’t either.
            Conectida brings people and communities across every field into one connected world.
          </p>
          <div className="hero-actions">
            <a className="button-primary" href="/signup">Create your account <span aria-hidden="true">↗</span></a>
            <a className="button-secondary" href="/login">Log in to Conectida <span aria-hidden="true">→</span></a>
          </div>
          <p className="hero-signup-note">New here? Join the network in a few steps.</p>
          <div className="hero-footnote"><span className="orbit-icon">◎</span> One world. Different fields. Connected people.</div>
        </div>

        <div className="hero-art" aria-label="Abstract illustration of connected communities">
          <div className="art-glow" />
          <div className="orbit orbit-one" />
          <div className="orbit orbit-two" />
          <div className="orbit orbit-three" />
          <div className="orbit-node node-one"><span>✳</span></div>
          <div className="orbit-node node-two"><span>⌘</span></div>
          <div className="orbit-node node-three"><span>✺</span></div>
          <div className="orbit-node node-four"><span>↗</span></div>
          <div className="orbit-node node-five"><span>◉</span></div>
          <div className="orbit-node node-six"><span>⌑</span></div>
          <div className="core-node"><BrandMark /><span>conectida</span><small>CONNECTED BY CURIOSITY</small></div>
          <div className="art-caption caption-top">A world of perspectives</div>
          <div className="art-caption caption-bottom">Find your next connection <span>↗</span></div>
        </div>
      </section>

      <section className="field-section section-wrap" id="fields">
        <div className="section-heading">
          <div>
            <div className="eyebrow">A place for every passion</div>
            <h2>What moves <span>you?</span></h2>
          </div>
          <p>Explore the fields you love. Discover the ones you haven’t met yet.</p>
        </div>
        <div className="field-grid">
          {fields.map((field) => (
            <article className={`field-card tone-${field.tone}`} key={field.name}>
              <div className="field-card-top">
                <span className="field-icon">{field.icon}</span>
                <span className="field-arrow" aria-hidden="true">↗</span>
              </div>
              <div>
                <h3>{field.name}</h3>
                <p>{field.detail}</p>
              </div>
              <div className="field-card-bottom"><span className="mini-dot" />{field.count}</div>
            </article>
          ))}
        </div>
        <p className="field-note">And many more — because human interests don’t stop at categories.</p>
      </section>

      <section className="cross-section" id="crossconnect">
        <div className="cross-inner section-wrap">
          <div className="cross-visual" aria-hidden="true">
            <div className="cross-ring ring-a" />
            <div className="cross-ring ring-b" />
            <div className="cross-center">✳</div>
            <div className="cross-label label-a"><span className="label-dot dot-violet" /> Design</div>
            <div className="cross-label label-b"><span className="label-dot dot-green" /> Science</div>
            <div className="cross-label label-c"><span className="label-dot dot-orange" /> Business</div>
            <div className="cross-label label-d"><span className="label-dot dot-blue" /> Technology</div>
          </div>
          <div className="cross-copy">
            <div className="eyebrow"><span className="sparkle">✳</span> The connection advantage</div>
            <h2>Good ideas rarely<br />stay in <span>one field.</span></h2>
            <p>CrossConnect is our vision for helping people discover meaningful connections beyond their usual circles — matching complementary interests, skills, and ambitions across disciplines.</p>
            <a className="text-link" href="#vision">Explore the idea <span aria-hidden="true">↗</span></a>
            <div className="concept-note">A core product direction we’re building toward.</div>
          </div>
        </div>
      </section>

      <section className="principles-section section-wrap" id="how-it-works">
        <div className="section-heading">
          <div>
            <div className="eyebrow">A simpler way to belong</div>
            <h2>One network.<br /><span>More possibility.</span></h2>
          </div>
          <p>Not another place to keep up with everything. A better way to connect what matters to you.</p>
        </div>
        <div className="principle-grid">
          {principles.map((item) => (
            <article className="principle-card" key={item.number}>
              <span className="principle-number">{item.number}</span>
              <h3>{item.title}</h3>
              <p>{item.text}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="closing-section section-wrap" id="vision">
        <div className="closing-card">
          <div className="closing-orb orb-one" />
          <div className="closing-orb orb-two" />
          <div className="closing-content">
            <div className="eyebrow"><span className="status-dot" /> The network is taking shape</div>
            <h2>Your world is bigger<br />than one <span>feed.</span></h2>
            <p>Conectida is being built for the curious, the ambitious, the makers, and everyone in between.</p>
            <a className="button-light" href="/signup">Create your account <span aria-hidden="true">↗</span></a>
          </div>
          <div className="closing-stamp"><BrandMark /><span>ONE WORLD<br />MANY CONNECTIONS</span></div>
        </div>
      </section>

      <footer className="footer section-wrap">
        <a className="brand footer-brand" href="#top"><BrandMark /><span>conectida<span className="brand-period">.</span></span></a>
        <p>One world. Different fields. Connected people.</p>
        <span className="footer-company">AIOWtech · Building a more connected world</span>
        <span className="copyright">© {new Date().getFullYear()} Conectida</span>
      </footer>
    </main>
  );
}