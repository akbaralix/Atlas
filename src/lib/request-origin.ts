import type { NextRequest } from "next/server";

/**
 * Public origin of the incoming request. Behind a reverse proxy (Render, etc.)
 * `request.url` holds the internal address (localhost:PORT), so redirects must
 * be built from the forwarded headers instead.
 */
export function requestOrigin(request: NextRequest): string {
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  if (!host) return new URL(request.url).origin;
  const proto = request.headers.get("x-forwarded-proto")?.split(",")[0].trim();
  return `${proto || new URL(request.url).protocol.slice(0, -1)}://${host}`;
}
