"use server";

import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type MeetingActionState = { error: string | null };

async function requireSignedIn() {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;
  if (error || typeof userId !== "string") redirect("/login?next=%2F");
  return { supabase, userId };
}

export async function createMeeting(_previousState: MeetingActionState, formData: FormData): Promise<MeetingActionState> {
  const { supabase, userId } = await requireSignedIn();
  const title = String(formData.get("title") ?? "").trim();
  const maxParticipants = Number(formData.get("maxParticipants") ?? 10);
  if (title.length < 3 || title.length > 80) return { error: "Meeting title 3 ते 80 characters दरम्यान असावे." };
  if (!Number.isInteger(maxParticipants) || maxParticipants < 2 || maxParticipants > 1000) return { error: "Participants limit 2 ते 1000 दरम्यान निवडा." };

  for (let attempt = 0; attempt < 3; attempt += 1) {
    const roomCode = randomBytes(6).toString("hex").toUpperCase();
    const { error } = await supabase.from("meetings").insert({ room_code: roomCode, host_id: userId, title, max_participants: maxParticipants });
    if (!error) redirect(`/meeting/${roomCode}`);
    if (error.code !== "23505") return { error: "Meeting तयार करता आले नाही. कृपया पुन्हा प्रयत्न करा." };
  }
  return { error: "Unique room code तयार करता आला नाही. पुन्हा प्रयत्न करा." };
}

function extractRoomCode(rawValue: string) {
  let code = rawValue.trim().toUpperCase();
  try {
    const url = new URL(rawValue.trim());
    const segments = url.pathname.split("/").filter(Boolean);
    code = (segments.at(-1) ?? "").toUpperCase();
  } catch {
    code = rawValue.trim().toUpperCase().replace(/[^A-F0-9]/g, "");
  }
  return /^[A-F0-9]{12}$/.test(code) ? code : null;
}

export async function joinMeeting(_previousState: MeetingActionState, formData: FormData): Promise<MeetingActionState> {
  const code = extractRoomCode(String(formData.get("roomCode") ?? ""));
  if (!code) return { error: "Meeting code 12 अक्षरांचा असावा किंवा MeetX invite link वापरा." };
  redirect(`/meeting/${code}`);
}

export async function joinMeetingAsGuest(_previousState: MeetingActionState, formData: FormData): Promise<MeetingActionState> {
  const roomCode = extractRoomCode(String(formData.get("roomCode") ?? ""));
  const guestName = String(formData.get("guestName") ?? "").trim();
  if (!roomCode) return { error: "Invalid meeting code." };
  if (guestName.length < 1 || guestName.length > 60) return { error: "तुमचे नाव 1 ते 60 अक्षरांमध्ये टाका." };

  const token = randomBytes(32).toString("hex");
  const tokenHash = createHash("sha256").update(token).digest("hex");
  const supabase = await createClient();
  const { error } = await supabase.rpc("join_meeting_as_guest", { p_room_code: roomCode, p_guest_name: guestName, p_token_hash: tokenHash });
  if (error) return { error: error.message };

  const cookieStore = await cookies();
  cookieStore.set(`meetx_guest_${roomCode}`, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: `/meeting/${roomCode}`,
    maxAge: 60 * 60 * 24,
  });
  redirect(`/meeting/${roomCode}`);
}
