import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

const LANGUAGE = /^[a-z]{2,3}(?:-[A-Z]{2})?$/;

export async function POST(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Sign in to translate posts." }, { status: 401 });

  const body = await request.json().catch(() => null);
  const text = typeof body?.text === "string" ? body.text.trim() : "";
  const target = typeof body?.target === "string" ? body.target : "";
  if (!text || text.length > 5000 || !LANGUAGE.test(target)) {
    return NextResponse.json({ error: "Provide post text (up to 5,000 characters) and a valid language code." }, { status: 400 });
  }
  const key = process.env.GOOGLE_TRANSLATE_API_KEY;
  if (!key) return NextResponse.json({ error: "Translation is not configured yet." }, { status: 503 });

  try {
    const response = await fetch(`https://translation.googleapis.com/language/translate/v2?key=${encodeURIComponent(key)}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ q: text, target, format: "text" }),
      cache: "no-store",
    });
    const result = await response.json();
    if (!response.ok) return NextResponse.json({ error: "The translation service could not translate this post." }, { status: 502 });
    const translation = result?.data?.translations?.[0]?.translatedText;
    if (typeof translation !== "string") return NextResponse.json({ error: "No translation was returned." }, { status: 502 });
    return NextResponse.json({ translation, detectedSourceLanguage: result.data.translations[0].detectedSourceLanguage ?? null });
  } catch {
    return NextResponse.json({ error: "Translation is temporarily unavailable." }, { status: 502 });
  }
}
