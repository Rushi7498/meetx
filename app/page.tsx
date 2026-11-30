"use client";

import { useActionState } from "react";
import { createMeeting, joinMeeting, type MeetingActionState } from "@/app/actions/meetings";

const initialState: MeetingActionState = { error: null };

export default function Home() {
  const [createState, createAction, isCreating] = useActionState(createMeeting, initialState);
  const [joinState, joinAction, isJoining] = useActionState(joinMeeting, initialState);

  return (
    <main className="shell">
      <nav className="topbar">
        <a className="brand" href="/"><span className="brand-mark">M</span> meet<span className="brand-x">X</span></a>
        <div className="nav-right"><span className="status-dot" /> Protected browser meetings <a className="nav-link" href="/account">My account</a></div>
      </nav>
      <section className="hero">
        <div className="eyebrow"><span className="live-dot" /> MEET. SHARE. CONNECT.</div>
        <h1>Make every meeting<br /><span>feel closer.</span></h1>
        <p className="hero-copy">Create a secure room, invite your team with a private code, and manage meeting access from your MeetX account.</p>
        <div className="action-grid">
          <form className="create-form" action={createAction}>
            <label className="form-label" htmlFor="meeting-title">Create a new meeting</label>
            <input id="meeting-title" name="title" placeholder="Meeting title (e.g. Team catch-up)" minLength={3} maxLength={80} required />
            <label className="form-label" htmlFor="meeting-limit">Maximum participants</label>
            <select id="meeting-limit" name="maxParticipants" defaultValue="10">
              <option value="2">2 participants</option>
              <option value="5">5 participants</option>
              <option value="10">10 participants</option>
              <option value="25">25 participants</option>
              <option value="50">50 participants</option>
              <option value="100">100 participants</option>
              <option value="250">250 participants</option>
              <option value="500">500 participants</option>
              <option value="1000">1000 participants</option>
            </select>
            <button type="submit" className="primary-btn" disabled={isCreating}>
              <span className="btn-icon">＋</span><span><strong>{isCreating ? "Creating room…" : "Create meeting"}</strong><small>Start a protected meeting room</small></span>
            </button>
            {createState.error && <p className="meeting-error" role="alert">{createState.error}</p>}
          </form>
          <form className="join-form" action={joinAction}>
            <label htmlFor="room">Join a meeting</label>
            <p className="join-hint">Enter a 12-character room code or paste an invite link.</p>
            <div className="join-row">
              <input id="room" name="roomCode" placeholder="e.g. A1B2C3D4E5F6" maxLength={300} required />
              <button type="submit" className="join-btn" disabled={isJoining}>{isJoining ? "Joining…" : "Join"} <span>→</span></button>
            </div>
            {joinState.error && <p className="meeting-error" role="alert">{joinState.error}</p>}
          </form>
        </div>
      </section>
      <section className="feature-row">
        <article className="feature-card"><div className="feature-icon purple">▣</div><h3>Host-led rooms</h3><p>Each room has a registered host and a participant limit selected at creation.</p></article>
        <article className="feature-card"><div className="feature-icon blue">◉</div><h3>Protected access</h3><p>Only signed-in MeetX accounts can create or join meeting rooms.</p></article>
        <article className="feature-card"><div className="feature-icon green">↗</div><h3>Share one code</h3><p>Invite participants using a private room code or meeting link.</p></article>
      </section>
      <section className="bottom-panel">
        <div><span className="panel-kicker">MEETX WORKSPACE</span><h2>Your meeting space starts here.</h2><p>Meeting rooms and participant access are stored securely in the MeetX database.</p></div>
        <a className="copy-btn" href="/account">View my account <span>→</span></a>
      </section>
      <footer><span>© 2026 MeetX</span><span>Built for conversations that matter.</span></footer>
    </main>
  );
}
