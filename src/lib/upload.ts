"use client";

import { createClient } from "@/lib/supabase/client";

const EXT: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/avif": "avif",
  "image/svg+xml": "svg",
};

export type UploadError = "fileType" | "fileSize" | "uploadFailed";

/**
 * Upload an image straight from the browser to Supabase Storage under
 * `<companyId>/` (Storage policies only allow writes to the user's own folder).
 * Type and size are validated here and again by the bucket configuration.
 */
export async function uploadImage(
  file: File,
  opts: { bucket: string; companyId: string; allowedTypes: string[]; maxBytes: number },
): Promise<{ ok: true; url: string; path: string } | { ok: false; error: UploadError }> {
  if (!opts.allowedTypes.includes(file.type)) return { ok: false, error: "fileType" };
  if (file.size > opts.maxBytes) return { ok: false, error: "fileSize" };
  const path = `${opts.companyId}/${crypto.randomUUID()}.${EXT[file.type] ?? "bin"}`;
  const supabase = createClient();
  const { error } = await supabase.storage.from(opts.bucket).upload(path, file, { contentType: file.type, cacheControl: "31536000", upsert: false });
  if (error) return { ok: false, error: "uploadFailed" };
  const { data } = supabase.storage.from(opts.bucket).getPublicUrl(path);
  return { ok: true, url: data.publicUrl, path };
}
