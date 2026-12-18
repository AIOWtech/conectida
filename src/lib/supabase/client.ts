import { createBrowserClient } from "@supabase/ssr";

export function createClient() {
  return createBrowserClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!);
}

let singleton: ReturnType<typeof createClient> | null = null;

/** Shared browser client so realtime channels and auth state are not duplicated. */
export function getBrowserClient() {
  if (!singleton) singleton = createClient();
  return singleton;
}
