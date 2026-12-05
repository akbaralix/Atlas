import path from "node:path";
import type { NextConfig } from "next";

const supabaseHost = (() => {
  try {
    return process.env.NEXT_PUBLIC_SUPABASE_URL
      ? new URL(process.env.NEXT_PUBLIC_SUPABASE_URL).hostname
      : null;
  } catch {
    return null;
  }
})();

// Private areas are never indexed: sent as an HTTP header too, so it also
// covers redirects and non-HTML responses.
const PRIVATE_PATHS = ["/dashboard", "/dashboard/:path*", "/onboarding", "/login", "/register", "/forgot-password", "/reset-password", "/auth/:path*"];
const NOINDEX = { key: "X-Robots-Tag", value: "noindex, nofollow" };
// Vercel preview deployments (or NEXT_PUBLIC_ALLOW_INDEXING=false) are hidden from search engines entirely.
const indexingAllowed =
  process.env.NEXT_PUBLIC_ALLOW_INDEXING !== "false" && (!process.env.VERCEL_ENV || process.env.VERCEL_ENV === "production");

const nextConfig: NextConfig = {
  poweredByHeader: false,
  experimental: {
    // Reuse already visited pages in the browser instead of asking the server
    // again on every navigation (seconds). Server actions that call
    // revalidatePath, and router.refresh(), still drop this cache immediately.
    staleTimes: { dynamic: 60, static: 300 },
  },
  async headers() {
    if (!indexingAllowed) return [{ source: "/:path*", headers: [NOINDEX] }];
    return PRIVATE_PATHS.map((source) => ({ source, headers: [NOINDEX] }));
  },
  images: {
    formats: ["image/avif", "image/webp"],
    qualities: [60, 75, 85],
    remotePatterns: [
      { protocol: "https", hostname: "images.unsplash.com" },
      { protocol: "https", hostname: "*.supabase.co", pathname: "/storage/v1/object/public/**" },
      ...(supabaseHost && !supabaseHost.endsWith(".supabase.co")
        ? [{ hostname: supabaseHost, pathname: "/storage/v1/object/public/**" }]
        : []),
    ],
  },
  turbopack: {
    // Pin the workspace root (a lockfile higher up the tree would otherwise be picked).
    root: path.resolve("."),
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
