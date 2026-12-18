import type { SupabaseClient } from "@supabase/supabase-js";
import { MAX_IMAGE_MB, MAX_VIDEO_MB } from "@/lib/constants";
import { fileExt } from "@/lib/utils";

export type Bucket = "avatars" | "covers" | "post-media" | "story-media";

export function validateMedia(file: File): string | null {
  const isImage = file.type.startsWith("image/");
  const isVideo = file.type.startsWith("video/");
  if (!isImage && !isVideo) return "Only images and videos are supported.";
  if (isImage && file.size > MAX_IMAGE_MB * 1024 * 1024) return `Images must be under ${MAX_IMAGE_MB} MB.`;
  if (isVideo && file.size > MAX_VIDEO_MB * 1024 * 1024) return `Videos must be under ${MAX_VIDEO_MB} MB.`;
  return null;
}

/** Uploads into the caller's own folder ({userId}/…) and returns the public URL. */
export async function uploadPublic(supabase: SupabaseClient, bucket: Bucket, userId: string, file: File): Promise<string> {
  const path = `${userId}/${crypto.randomUUID()}.${fileExt(file.name)}`;
  const { error } = await supabase.storage.from(bucket).upload(path, file, { contentType: file.type, cacheControl: "31536000" });
  if (error) throw error;
  return supabase.storage.from(bucket).getPublicUrl(path).data.publicUrl;
}
