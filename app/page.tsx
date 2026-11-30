"use client";

import { useState } from "react";

export default function Home() {
  const [roomCode, setRoomCode] = useState("");
  const [copied, setCopied] = useState(false);

  function createMeeting() {
    const id = "mx-" + crypto.randomUUID().slice(0, 8);
    window.location.href = "/meeting/" + id;
  }

  function joinMeeting(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const id = roomCode.trim().replace(/^.*\//, "");
    if (id) window.location.href = "/meeting/" + encodeURIComponent(id);
  }

  async function copyInvite() {
    await navigator.clipboard.writeText(window.location.origin + "/meeting/meetx-demo");
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  }

  return (
    <main className="shell">
      <nav className="topbar">
        <a className="brand" href="/"><span className="brand-mark">M</span> meet<span className="brand-x">X</span></a>
        <div className="nav-right"><span className="status-dot" /> Browser-based meetings <a className="nav-link" href="/login">Log in</a><a className="nav-signup" href="/signup">Create account</a></div>
      </nav>
      <section className="hero">
        <div className="eyebrow"><span className="live-dot" /> MEET. SHARE. CONNECT.</div>
        <h1>Make every meeting<br /><span>feel closer.</span></h1>
        <p className="hero-copy">A simple space for conversations, team meetings and large online events. Join directly from your browser.</p>
        <div className="action-grid">
          <button className="primary-btn" onClick={createMeeting}>
            <span className="btn-icon">＋</span><span><strong>New meeting</strong><small>Start an instant meeting</small></span>
          </button>
          <form className="join-form" onSubmit={joinMeeting}>
            <label htmlFor="room">Join with a code or link</label>
            <div className="join-row">
              <input id="room" value={roomCode} onChange={e => setRoomCode(e.target.value)} placeholder="Enter meeting code" required />
              <button type="submit" className="join-btn">Join <span>→</span></button>
            </div>
          </form>
        </div>
      </section>
      <section className="feature-row">
        <article className="feature-card"><div className="feature-icon purple">▣</div><h3>Host-led controls</h3><p>Hosts decide who can turn on their camera and microphone.</p></article>
        <article className="feature-card"><div className="feature-icon blue">◉</div><h3>Meet in your browser</h3><p>No desktop app installation required for participants.</p></article>
        <article className="feature-card"><div className="feature-icon green">↗</div><h3>Share one link</h3><p>Invite people with a simple meeting link.</p></article>
      </section>
      <section className="bottom-panel">
        <div><span className="panel-kicker">MEETX WORKSPACE</span><h2>Your meeting space starts here.</h2><p>Create a room or enter a meeting code to continue.</p></div>
        <button className="copy-btn" onClick={copyInvite}>{copied ? "Copied!" : "Copy demo invite link"} <span>↗</span></button>
      </section>
      <footer><span>© 2026 MeetX</span><span>Built for conversations that matter.</span></footer>
    </main>
  );
}
