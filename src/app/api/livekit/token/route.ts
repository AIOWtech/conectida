import { NextResponse } from "next/server";
import { AccessToken } from "livekit-server-sdk";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });

    const body = await request.json().catch(() => null);
    const roomName = typeof body?.roomName === "string" ? body.roomName : "";
    if (!/^[a-z0-9-]{10,80}$/.test(roomName)) return NextResponse.json({ error: "Invalid room." }, { status: 400 });

    const { data: session, error } = await supabase.from("live_sessions")
      .select("id, title, host_id, status").eq("room_name", roomName).eq("status", "live").maybeSingle();
    if (error || !session) return NextResponse.json({ error: "This live session is no longer available." }, { status: 404 });

    const { data: profile } = await supabase.from("profiles").select("display_name, username").eq("id", user.id).single();
    const apiKey = process.env.LIVEKIT_API_KEY;
    const apiSecret = process.env.LIVEKIT_API_SECRET;
    const serverUrl = process.env.LIVEKIT_URL;
    if (!apiKey || !apiSecret || !serverUrl) return NextResponse.json({ error: "Live sessions are not configured yet." }, { status: 503 });

    const token = new AccessToken(apiKey, apiSecret, {
      identity: user.id,
      name: profile?.display_name || profile?.username || "Conectida member",
      ttl: "30m",
    });
    token.addGrant({ roomJoin: true, room: roomName, canPublish: true, canSubscribe: true, canPublishData: true });
    return NextResponse.json({ token: await token.toJwt(), serverUrl, title: session.title });
  } catch {
    return NextResponse.json({ error: "Could not create a session token." }, { status: 500 });
  }
}
