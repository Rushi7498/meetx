import Link from "next/link";
import { cookies } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import CopyInviteButton from "@/components/copy-invite-button";
import GuestJoinForm from "@/components/guest-join-form";
import LiveMeeting from "@/components/live-meeting";

type MeetingDetails = {
  id: string;
  room_code: string;
  host_id: string;
  title: string;
  status: "open" | "closed";
  max_participants: number;
  created_at: string;
  participant_count: number;
  guest_name?: string | null;
};

function JoinLanding({ roomCode }: { roomCode: string }) {
  return (
    <main className="meeting-shell">
      <header className="meeting-top">
        <Link className="brand" href="/"><span className="brand-mark">M</span> meet<span className="brand-x">X</span></Link>
        <span className="room-pill">GUEST ACCESS</span>
      </header>
      <section className="meeting-card guest-card">
        <div className="meeting-symbol">◉</div>
        <p className="eyebrow">JOIN MEETX</p>
        <h1>Join the meeting</h1>
        <p className="meeting-copy">Enter your name to join. You do not need to create an account or provide an email address.</p>
        <GuestJoinForm roomCode={roomCode} />
      </section>
      <footer className="meeting-footer">MeetX · Guest access</footer>
    </main>
  );
}

export default async function MeetingPage({ params }: { params: Promise<{ roomId: string }> }) {
  const { roomId } = await params;
  const roomCode = roomId.toUpperCase();
  if (!/^[A-F0-9]{12}$/.test(roomCode)) return <JoinLanding roomCode={roomCode} />;

  const supabase = await createClient();
  const { data: authData } = await supabase.auth.getClaims();
  const userId = authData?.claims?.sub;
  let meeting: MeetingDetails | null = null;
  let isHost = false;
  let displayName = "";

  if (typeof userId === "string") {
    const { data: hostMeeting } = await supabase
      .rpc("get_meeting_details", { p_room_code: roomCode })
      .single();
    const hostResult = hostMeeting as MeetingDetails | null;
    if (hostResult && hostResult.host_id === userId) {
      meeting = hostResult;
      isHost = true;
    }
  }

  if (!meeting) {
    const cookieStore = await cookies();
    const guestToken = cookieStore.get(`meetx_guest_${roomCode}`)?.value;
    if (!guestToken) return <JoinLanding roomCode={roomCode} />;

    const { createHash } = await import("node:crypto");
    const tokenHash = createHash("sha256").update(guestToken).digest("hex");
    const { data: guestResult } = await supabase
      .rpc("get_guest_meeting_details", { p_room_code: roomCode, p_token_hash: tokenHash })
      .single();
    meeting = guestResult as MeetingDetails | null;
    displayName = meeting?.guest_name ?? "";
    if (!meeting) return <JoinLanding roomCode={roomCode} />;
  }

  return (
    <main className="meeting-shell">
      <header className="meeting-top">
        <Link className="brand" href="/"><span className="brand-mark">M</span> meet<span className="brand-x">X</span></Link>
        <span className="room-pill">{isHost ? "HOST ROOM" : "GUEST PARTICIPANT"}</span>
      </header>
      <section className="meeting-card room-card">
        <div className="meeting-symbol">◉</div>
        <p className="eyebrow">MEETX SECURE MEETING</p>
        <h1>{meeting.title}</h1>
        <p className="meeting-copy">{isHost ? "You created this room. Share the invite link with participants." : `Welcome, ${displayName}. You joined this meeting as a guest.`}</p>
        <div className="room-code-box">
          <span>MEETING CODE</span>
          <strong>{meeting.room_code}</strong>
        </div>
        <div className="room-info">
          <div><span>YOUR ROLE</span><strong>{isHost ? "Host" : "Guest"}</strong></div>
          <div><span>PARTICIPANTS</span><strong>{meeting.participant_count} / {meeting.max_participants}</strong></div>
          <div><span>ROOM STATUS</span><strong>{meeting.status === "open" ? "Open" : "Closed"}</strong></div>
        </div>
        <div className="invite-actions">
          {isHost && <CopyInviteButton roomCode={meeting.room_code} />}
          <Link className="secondary-btn" href="/">Back to dashboard</Link>
        </div>
      </section>
      {meeting.status === "open" ? (
        <LiveMeeting roomCode={meeting.room_code} displayName={isHost ? "MeetX Host" : displayName} />
      ) : (
        <section className="meeting-card"><p className="meeting-copy">This meeting has been closed by the host.</p></section>
      )}
      <footer className="meeting-footer">MeetX · Live meeting prototype</footer>
    </main>
  );
}
