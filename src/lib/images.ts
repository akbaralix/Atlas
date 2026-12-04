import { SUPABASE_URL } from "@/lib/env";

const OPTIMIZABLE_HOSTS = ["images.unsplash.com"];

/** True when next/image may optimise this URL (host is in next.config remotePatterns). */
export function isOptimizableImage(src: string): boolean {
  try {
    const url = new URL(src);
    if (OPTIMIZABLE_HOSTS.includes(url.hostname)) return true;
    if (url.protocol === "https:" && url.hostname.endsWith(".supabase.co") && url.pathname.startsWith("/storage/v1/object/public/")) {
      return true;
    }
    if (SUPABASE_URL && url.origin === new URL(SUPABASE_URL).origin && url.protocol === "https:") return true;
    return false;
  } catch {
    return false;
  }
}

/** Public URL of a file in a Supabase Storage bucket. */
export function storagePublicUrl(bucket: string, path: string): string {
  return `${SUPABASE_URL.replace(/\/$/, "")}/storage/v1/object/public/${bucket}/${path}`;
}

/** Validate an image URL we are willing to store for a product/company. */
export function isAllowedImageUrl(src: string): boolean {
  try {
    const url = new URL(src);
    if (url.hostname === "images.unsplash.com" && url.protocol === "https:") return true;
    if (SUPABASE_URL && src.startsWith(`${SUPABASE_URL.replace(/\/$/, "")}/storage/v1/object/public/`)) return true;
    return false;
  } catch {
    return false;
  }
}
