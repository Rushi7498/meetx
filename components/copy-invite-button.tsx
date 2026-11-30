"use client";

import { useState } from "react";

export default function CopyInviteButton({ roomCode }: { roomCode: string }) {
  const [copied, setCopied] = useState(false);

  async function copyInvite() {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/meeting/${roomCode}`);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  }

  return (
    <button className="copy-btn" type="button" onClick={copyInvite}>
      {copied ? "Invite link copied!" : "Copy invite link"} <span>↗</span>
    </button>
  );
}
