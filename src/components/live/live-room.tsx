"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { LiveKitRoom, VideoConference } from "@livekit/components-react";
import "@livekit/components-styles";
import { Button } from "@/components/ui/button";

export function LiveRoom({ roomName, isHost }: { roomName: string; isHost: boolean }) {
  const router = useRouter();
  const [credentials, setCredentials] = useState<{ token: string; serverUrl: string } | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    fetch("/api/livekit/token", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ roomName }),
    }).then(async (res) => {
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Unable to join this session.");
      if (active) setCredentials({ token: data.token, serverUrl: data.serverUrl });
    }).catch((e) => { if (active) setError(e.message); });
    return () => { active = false; };
  }, [roomName]);

  if (error) return <div className="card space-y-3 p-6"><p className="text-sm text-danger">{error}</p><Button variant="outline" onClick={() => router.push("/live")}>Back to Live Sessions</Button></div>;
  if (!credentials) return <div className="card p-6 text-sm text-muted-foreground">Connecting securely to the live room…</div>;

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-3"><p className="text-sm text-muted-foreground">Keep your camera and microphone controls inside the room toolbar.</p><Button variant="outline" onClick={() => router.push("/live")}>Leave room</Button></div>
      <div className="overflow-hidden rounded-2xl border border-border bg-black" style={{ minHeight: "min(70vh, 720px)" }}>
        <LiveKitRoom token={credentials.token} serverUrl={credentials.serverUrl} connect audio video onDisconnected={() => router.push("/live")} data-lk-theme="default" style={{ height: "min(70vh, 720px)" }}>
          <VideoConference />
        </LiveKitRoom>
      </div>
      {isHost && <p className="text-xs text-muted-foreground">You are hosting this session. End the session from the Live Sessions page when finished.</p>}
    </div>
  );
}
