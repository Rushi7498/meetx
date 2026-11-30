import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import CopyInviteButton from "@/components/copy-invite-button";

type MeetingDetails = {
  id: string;
  room_code: string;
  host_id: string;
  title: string;
  status: "open" | "closed";
  max_participants: number;
  created_at: string;
  participant_count: number;
};

export default async function MeetingPage({ params }: { params: Promise<{ roomId: string }> }) {
  const { roomId } = await params;
  const roomCode = roomId.toUpperCase();
  const supabase = await createClient();
  const { data: authData, error: authError } = await supabase.auth.getClaims();
  const userId = authData?.claims?.sub;

  if (authError || typeof userId !== "string") {
    redirect(`/login?next=${encodeURIComponent(`/meeting/${roomCode}`)}`);
  }

  const { error: joinError } = await supabase.rpc("join_meeting_by_code", {
    p_room_code: roomCode,
  });

  if (joinError) {
    return (
      <main className="meeting-shell">
        <header className="meeting-top">
          <Link className="brand" href="/"><span className="brand-mark">M</span> meet<span className="brand-x">X</span></Link>
          <span className="room-pill">MEETING</span>
        </header>
        <section className="meeting-card">
          <div className="meeting-symbol">!</div>
          <p className="eyebrow">ROOM UNAVAILABLE</p>
          <h1>Could not join this meeting.</h1>
          <p className="meeting-copy">{joinError.message}</p>
          <Link className="primary-btn back-btn" href="/">← Back to dashboard</Link>
        </section>
      </main>
    );
  }

  const { data: meetingResult, error: detailsError } = await supabase
    .rpc("get_meeting_details", { p_room_code: roomCode })
    .single();
  const meeting = meetingResult as MeetingDetails | null;

  if (detailsError || !meeting) {
    return (
      <main className="meeting-shell">
        <header className="meeting-top">
          <Link className="brand" href="/"><span className="brand-mark">M</span> meet<span className="brand-x">X</span></Link>
          <span className="room-pill">MEETING</span>
        </header>
        <section className="meeting-card">
          <h1>Meeting details unavailable.</h1>
          <p className="meeting-copy">Please return to the dashboard and try joining again.</p>
          <Link className="primary-btn back-btn" href="/">← Back to dashboard</Link>
        </section>
      </main>
    );
  }

  const isHost = meeting.host_id === userId;

  return (
    <main className="meeting-shell">
      <header className="meeting-top">
        <Link className="brand" href="/"><span className="brand-mark">M</span> meet<span className="brand-x">X</span></Link>
        <span className="room-pill">{isHost ? "HOST ROOM" : "PARTICIPANT ROOM"}</span>
      </header>
      <section className="meeting-card room-card">
        <div className="meeting-symbol">◉</div>
        <p className="eyebrow">MEETX SECURE MEETING</p>
        <h1>{meeting.title}</h1>
        <p className="meeting-copy">Your room is active in the MeetX database. Registered participants can join using this room code or invite link.</p>
        <div className="room-code-box">
          <span>MEETING CODE</span>
          <strong>{meeting.room_code}</strong>
        </div>
        <div className="room-info">
          <div><span>YOUR ROLE</span><strong>{isHost ? "Host" : "Participant"}</strong></div>
          <div><span>PARTICIPANTS</span><strong>{meeting.participant_count} / {meeting.max_participants}</strong></div>
          <div><span>ROOM STATUS</span><strong>{meeting.status === "open" ? "Open" : "Closed"}</strong></div>
        </div>
        <div className="invite-actions">
          <CopyInviteButton roomCode={meeting.room_code} />
          <Link className="secondary-btn" href="/">Back to dashboard</Link>
        </div>
        <p className="meeting-notice">Room creation, membership and capacity are connected. Live camera, microphone and screen sharing are the next development stage.</p>
      </section>
      <footer className="meeting-footer">MeetX · Secure room prototype</footer>
    </main>
  );
}
