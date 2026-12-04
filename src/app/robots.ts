import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/env";
import { absoluteUrl, isIndexingAllowed } from "@/lib/seo";

export default function robots(): MetadataRoute.Robots {
  // Preview / staging deployments must never be indexed.
  if (!isIndexingAllowed()) return { rules: { userAgent: "*", disallow: "/" } };
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      // Private areas. Sign-in pages stay crawlable so search engines can read
      // their noindex tag; they are kept out of results that way.
      disallow: ["/dashboard", "/onboarding", "/auth/"],
    },
    sitemap: absoluteUrl("/sitemap.xml"),
    host: siteUrl(),
  };
}
