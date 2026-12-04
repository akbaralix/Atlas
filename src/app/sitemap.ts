import type { MetadataRoute } from "next";
import { CATEGORY_SLUGS } from "@/lib/constants";
import { getSitemapData } from "@/lib/data/catalog";
import { LOCALES } from "@/lib/i18n/config";
import { localeVariants } from "@/lib/i18n/routing";
import { absoluteUrl } from "@/lib/seo";

// Rebuilt at most once an hour, so new listings appear without a deploy.
export const revalidate = 3600;

type Entry = MetadataRoute.Sitemap[number];

/** One <url> per language, each listing every language version (hreflang). */
function localized(path: string, extra: Omit<Entry, "url" | "alternates"> = {}): Entry[] {
  const variants = localeVariants(path);
  const languages: Record<string, string> = { "x-default": absoluteUrl(variants.en) };
  for (const l of LOCALES) languages[l] = absoluteUrl(variants[l]);
  return LOCALES.map((l) => ({ url: absoluteUrl(variants[l]), alternates: { languages }, ...extra }));
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { products, suppliers } = await getSitemapData().catch(() => ({ products: [], suppliers: [] }));
  const newest = (dates: string[]) => (dates.length ? new Date(dates.reduce((a, b) => (a > b ? a : b))) : undefined);
  const catalogueDate = newest(products.map((p) => p.updatedAt));

  // Only categories and countries that actually have public listings (no empty pages).
  const categories = CATEGORY_SLUGS.filter((slug) => products.some((p) => p.categorySlug === slug));
  const countries = [...new Set(suppliers.map((s) => s.country))].sort();

  return [
    ...localized("/", { lastModified: catalogueDate, changeFrequency: "daily", priority: 1 }),
    ...localized("/marketplace", { lastModified: catalogueDate, changeFrequency: "daily", priority: 0.9 }),
    ...localized("/suppliers", { lastModified: newest(suppliers.map((s) => s.updatedAt)), changeFrequency: "daily", priority: 0.9 }),
    ...categories.flatMap((slug) =>
      localized(`/marketplace?category=${slug}`, {
        lastModified: newest(products.filter((p) => p.categorySlug === slug).map((p) => p.updatedAt)),
        changeFrequency: "daily",
        priority: 0.8,
      }),
    ),
    ...countries.flatMap((country) => localized(`/suppliers?country=${country}`, { changeFrequency: "weekly", priority: 0.7 })),
    ...suppliers.flatMap((s) => localized(`/suppliers/${s.id}`, { lastModified: new Date(s.updatedAt), changeFrequency: "weekly", priority: 0.7 })),
    ...products.flatMap((p) => localized(`/marketplace/${p.id}`, { lastModified: new Date(p.updatedAt), changeFrequency: "weekly", priority: 0.6 })),
  ];
}
