"use server";

import { randomBytes } from "node:crypto";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type MeetingActionState = { error: string | null };

async function requireSignedIn() {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;
  if (error || typeof userId !== "string") {
    redirect("/login?next=%2F");
  }
  return { supabase, userId };
}

export async function createMeeting(
  _previousState: MeetingActionState,
  formData: FormData,
): Promise<MeetingActionState> {
  const { supabase, userId } = await requireSignedIn();
  const title = String(formData.get("title") ?? "").trim();
  const maxParticipants = Number(formData.get("maxParticipants") ?? 10);

  if (title.length < 3 || title.length > 80) {
    return { error: "Meeting title 3 ते 80 characters दरम्यान असावे." };
  }
  if (!Number.isInteger(maxParticipants) || maxParticipants < 2 || maxParticipants > 1000) {
    return { error: "Participants limit 2 ते 1000 दरम्यान निवडा." };
  }

  for (let attempt = 0; attempt < 3; attempt += 1) {
    const roomCode = randomBytes(6).toString("hex").toUpperCase();
    const { error } = await supabase.from("meetings").insert({
      room_code: roomCode,
      host_id: userId,
      title,
      max_participants: maxParticipants,
    });

    if (!error) {
      redirect(`/meeting/${roomCode}`);
    }
    if (error.code !== "23505") {
      return { error: "Meeting तयार करता आले नाही. कृपया पुन्हा प्रयत्न करा." };
    }
  }

  return { error: "Unique room code तयार करता आला नाही. पुन्हा प्रयत्न करा." };
}

export async function joinMeeting(
  _previousState: MeetingActionState,
  formData: FormData,
): Promise<MeetingActionState> {
  await requireSignedIn();
  const rawValue = String(formData.get("roomCode") ?? "").trim();
  if (!rawValue) return { error: "Meeting code किंवा invite link टाका." };

  let code = rawValue.toUpperCase();
  try {
    const url = new URL(rawValue);
    const segments = url.pathname.split("/").filter(Boolean);
    code = (segments.at(-1) ?? "").toUpperCase();
  } catch {
    code = rawValue.toUpperCase().replace(/[^A-F0-9]/g, "");
  }

  if (!/^[A-F0-9]{12}$/.test(code)) {
    return { error: "Meeting code 12 अक्षरांचा असावा किंवा MeetX invite link वापरा." };
  }

  redirect(`/meeting/${code}`);
}
