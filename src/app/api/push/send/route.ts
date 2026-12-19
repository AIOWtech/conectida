import { NextResponse } from "next/server";
import webpush from "web-push";
import { createClient } from "@supabase/supabase-js";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const secret = process.env.PUSH_SEND_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const body = await request.json().catch(() => null);
  const record = body?.record ?? body;
  const userId = record?.user_id;
  if (typeof userId !== "string") return NextResponse.json({ error: "Notification user_id is required." }, { status: 400 });

  const { NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_SUBJECT } = process.env;
  if (!NEXT_PUBLIC_SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY || !VAPID_PUBLIC_KEY || !VAPID_PRIVATE_KEY || !VAPID_SUBJECT) {
    return NextResponse.json({ error: "Push delivery is not configured." }, { status: 503 });
  }

  const admin = createClient(NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });
  const { data: subscriptions, error } = await admin.from("push_subscriptions").select("endpoint,p256dh,auth").eq("user_id", userId);
  if (error) return NextResponse.json({ error: "Could not load device subscriptions." }, { status: 500 });
  if (!subscriptions?.length) return NextResponse.json({ sent: 0 });

  webpush.setVapidDetails(VAPID_SUBJECT, VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY);
  const payload = JSON.stringify({
    title: "Conectida",
    body: "You have a new notification.",
    url: "/notifications",
    tag: record.id ? `conectida-${record.id}` : "conectida-notification",
  });
  const results = await Promise.all(subscriptions.map(async (sub) => {
    try {
      await webpush.sendNotification({ endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } }, payload);
      return { endpoint: sub.endpoint, ok: true };
    } catch (err: any) {
      if (err?.statusCode === 404 || err?.statusCode === 410) {
        await admin.from("push_subscriptions").delete().eq("endpoint", sub.endpoint);
      }
      return { endpoint: sub.endpoint, ok: false };
    }
  }));
  return NextResponse.json({ sent: results.filter((r) => r.ok).length, removedOrFailed: results.filter((r) => !r.ok).length });
}
