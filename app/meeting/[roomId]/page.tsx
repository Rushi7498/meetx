import Link from "next/link";

export default async function MeetingPage({ params }: { params: Promise<{ roomId: string }> }) {
  const { roomId } = await params;
  return (
    <main className="meeting-shell">
      <header className="meeting-top">
        <Link className="brand" href="/"><span className="brand-mark">M</span> meet<span className="brand-x">X</span></Link>
        <span className="room-pill">ROOM · {roomId}</span>
      </header>
      <section className="meeting-card">
        <div className="meeting-symbol">◉</div>
        <p className="eyebrow">MEETX NORMAL MEETING</p>
        <h1>Your meeting room is ready.</h1>
        <p className="meeting-copy">This is the first cloud prototype. The meeting interface is prepared, but the self-hosted Jitsi media server and secure host moderation have not been connected yet.</p>
        <div className="meeting-notes">
          <div><strong>Host-controlled speakers</strong><span>Host will set the active camera and microphone limit.</span></div>
          <div><strong>Browser access</strong><span>No participant app installation required.</span></div>
          <div><strong>Room code</strong><span>{roomId}</span></div>
        </div>
        <Link className="primary-btn back-btn" href="/">← Back to dashboard</Link>
      </section>
      <footer className="meeting-footer">MeetX · Early cloud prototype</footer>
    </main>
  );
}
