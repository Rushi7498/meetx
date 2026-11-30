"use client";

import { useActionState } from "react";
import { joinMeetingAsGuest, type MeetingActionState } from "@/app/actions/meetings";

const initialState: MeetingActionState = { error: null };

export default function GuestJoinForm({ roomCode }: { roomCode: string }) {
  const [state, action, pending] = useActionState(joinMeetingAsGuest, initialState);

  return (
    <form className="guest-join-form" action={action}>
      <input type="hidden" name="roomCode" value={roomCode} />
      <label htmlFor="guest-name">Your name</label>
      <input id="guest-name" name="guestName" type="text" placeholder="Enter your name" autoComplete="name" minLength={1} maxLength={60} required />
      <button type="submit" className="primary-btn" disabled={pending}>
        {pending ? "Joining meeting…" : "Join meeting"}
      </button>
      {state.error && <p className="meeting-error" role="alert">{state.error}</p>}
      <p className="meeting-notice">No account, email or password needed. Enter your name to join as a guest.</p>
    </form>
  );
}
