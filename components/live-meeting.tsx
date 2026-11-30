"use client";

import { useEffect, useRef, useState } from "react";

type JitsiApi = {
  dispose: () => void;
};

declare global {
  interface Window {
    JitsiMeetExternalAPI?: new (
      domain: string,
      options: {
        roomName: string;
        parentNode: HTMLElement;
        width: string | number;
        height: string | number;
        userInfo: { displayName: string };
        configOverwrite?: Record<string, unknown>;
        interfaceConfigOverwrite?: Record<string, unknown>;
        onload?: () => void;
      }
    ) => JitsiApi;
  }
}

export default function LiveMeeting({
  roomCode,
  displayName,
}: {
  roomCode: string;
  displayName: string;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const apiRef = useRef<JitsiApi | null>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");

  useEffect(() => {
    let cancelled = false;

    const startMeeting = () => {
      if (cancelled || !containerRef.current || !window.JitsiMeetExternalAPI) return;

      try {
        apiRef.current?.dispose();
        apiRef.current = new window.JitsiMeetExternalAPI("meet.jit.si", {
          roomName: `MeetX_${roomCode}`,
          parentNode: containerRef.current,
          width: "100%",
          height: "100%",
          userInfo: { displayName },
          configOverwrite: {
            prejoinPageEnabled: true,
            startWithAudioMuted: true,
            startWithVideoMuted: true,
            disableDeepLinking: true,
            enableWelcomePage: false,
          },
          interfaceConfigOverwrite: {
            SHOW_JITSI_WATERMARK: false,
            SHOW_WATERMARK_FOR_GUESTS: false,
            MOBILE_APP_PROMO: false,
            TOOLBAR_BUTTONS: [
              "microphone",
              "camera",
              "desktop",
              "chat",
              "raisehand",
              "participants-pane",
              "tileview",
              "fullscreen",
              "hangup",
              "settings",
            ],
          },
          onload: () => {
            if (!cancelled) setStatus("ready");
          },
        });
        setStatus("ready");
      } catch {
        setStatus("error");
      }
    };

    if (window.JitsiMeetExternalAPI) {
      startMeeting();
    } else {
      let script = document.getElementById("meetx-jitsi-api") as HTMLScriptElement | null;
      if (!script) {
        script = document.createElement("script");
        script.id = "meetx-jitsi-api";
        script.src = "https://meet.jit.si/external_api.js";
        script.async = true;
        document.head.appendChild(script);
      }

      const onLoad = () => startMeeting();
      const onError = () => {
        if (!cancelled) setStatus("error");
      };
      script.addEventListener("load", onLoad);
      script.addEventListener("error", onError);

      if (window.JitsiMeetExternalAPI) startMeeting();

      return () => {
        cancelled = true;
        script?.removeEventListener("load", onLoad);
        script?.removeEventListener("error", onError);
        apiRef.current?.dispose();
        apiRef.current = null;
      };
    }

    return () => {
      cancelled = true;
      apiRef.current?.dispose();
      apiRef.current = null;
    };
  }, [roomCode, displayName]);

  return (
    <section className="live-meeting-section">
      <div className="live-meeting-heading">
        <div>
          <p className="eyebrow">LIVE AUDIO & VIDEO</p>
          <h2>Meeting room</h2>
          <p className="live-meeting-copy">
            Allow camera and microphone access when your browser asks. Use the meeting toolbar to share your screen.
          </p>
        </div>
        <span className={`live-status ${status}`}>
          <i /> {status === "loading" ? "Connecting" : status === "ready" ? "Connecting to Jitsi" : "Connection issue"}
        </span>
      </div>
      {status === "error" && (
        <div className="live-meeting-error" role="alert">
          The live meeting could not load. Check your internet connection and allow access to meet.jit.si, then refresh this page.
        </div>
      )}
      <div className="jitsi-frame-wrap">
        <div ref={containerRef} className="jitsi-frame" />
        {status === "loading" && <div className="jitsi-loading">Loading live meeting…</div>}
      </div>
      <p className="live-meeting-disclaimer">
        Prototype mode: this room uses the public Jitsi service. Media quality and participant capacity depend on that service; MeetX does not yet guarantee large-scale or 1,000-person live sessions.
      </p>
    </section>
  );
}
