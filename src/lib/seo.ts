import type { Metadata } from "next";
import { siteUrl } from "./env";
import { DEFAULT_LOCALE, LOCALES, type Locale } from "./i18n/config";
import { localizePath } from "./i18n/routing";

export const SITE_NAME = "ATLAS";

/** Open Graph locale codes. */
export const OG_LOCALE: Record<Locale, string> = { en: "en_US", ru: "ru_RU", uz: "uz_UZ" };

/** Absolute URL on the configured production domain (NEXT_PUBLIC_SITE_URL). */
export function absoluteUrl(path = "/"): string {
  return new URL(path, `${siteUrl()}/`).toString();
}

/**
 * Indexing is on only for the production deployment. Vercel preview builds
 * (and any build with NEXT_PUBLIC_ALLOW_INDEXING=false) ask search engines to stay away.
 */
export function isIndexingAllowed(): boolean {
  if (process.env.NEXT_PUBLIC_ALLOW_INDEXING === "false") return false;
  const vercelEnv = process.env.VERCEL_ENV;
  return !vercelEnv || vercelEnv === "production";
}

/** Canonical URL plus hreflang links for every language version of a public path. */
export function localeAlternates(path: string, locale: Locale): NonNullable<Metadata["alternates"]> {
  const languages: Record<string, string> = {};
  for (const l of LOCALES) languages[l] = localizePath(path, l);
  languages["x-default"] = localizePath(path, DEFAULT_LOCALE);
  return { canonical: localizePath(path, locale), languages };
}

/** True for user text worth putting in structured data (not empty or punctuation only). */
export function isMeaningfulText(text: string | null | undefined): text is string {
  // A letter (any script) has distinct upper/lower case forms; digits count too.
  const signal = [...(text ?? "")].filter((ch) => ch.toLowerCase() !== ch.toUpperCase() || (ch >= "0" && ch <= "9"));
  return signal.length >= 3;
}

/** Fits a description into the ~160 characters search results show, on a word boundary. */
export function clampDescription(text: string | null | undefined, max = 160): string {
  const clean = (text ?? "").replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max - 1);
  const lastSpace = cut.lastIndexOf(" ");
  return `${(lastSpace > max * 0.6 ? cut.slice(0, lastSpace) : cut).replace(/[\s,.;:–—-]+$/, "")}…`;
}

interface PageMetadataInput {
  locale: Locale;
  /** Public path without locale prefix, e.g. "/marketplace?category=cotton-fabric". */
  path: string;
  title: string;
  description: string;
  /** Use the title as-is instead of the "%s · ATLAS" template. */
  absoluteTitle?: boolean;
  /** Page-specific share images; omit to use the site-wide Open Graph image. */
  images?: { url: string; alt?: string; width?: number; height?: number }[];
  type?: "website" | "article";
  /** Keep the page out of the index (links are still followed). */
  noindex?: boolean;
}

/** Title, description, canonical, hreflang, Open Graph and Twitter tags for a public page. */
export function pageMetadata({ locale, path, title, description, absoluteTitle, images, type = "website", noindex }: PageMetadataInput): Metadata {
  const fullTitle = absoluteTitle ? title : `${title} · ${SITE_NAME}`;
  const desc = clampDescription(description);
  return {
    title: absoluteTitle ? { absolute: title } : title,
    description: desc,
    alternates: localeAlternates(path, locale),
    openGraph: {
      type,
      siteName: SITE_NAME,
      title: fullTitle,
      description: desc,
      url: localizePath(path, locale),
      locale: OG_LOCALE[locale],
      alternateLocale: LOCALES.filter((l) => l !== locale).map((l) => OG_LOCALE[l]),
      ...(images?.length ? { images } : {}),
    },
    twitter: {
      card: "summary_large_image",
      title: fullTitle,
      description: desc,
      ...(images?.length ? { images: images.map((i) => i.url) } : {}),
    },
    ...(noindex ? { robots: { index: false, follow: true } } : {}),
  };
}

/** Metadata for pages that must never appear in search results. */
export const NO_INDEX: Metadata["robots"] = { index: false, follow: false, nocache: true, googleBot: { index: false, follow: false } };

// Characters that could end the <script> element or break it as JavaScript.
const UNSAFE_JSON_CHARS = new RegExp(`[${String.fromCharCode(0x3c, 0x2028, 0x2029)}]`, "g");
const BACKSLASH = String.fromCharCode(92);

/** Serialize JSON-LD safely for a <script> tag (escapes <, U+2028 and U+2029). */
export function jsonLdString(data: unknown): string {
  return JSON.stringify(data).replace(UNSAFE_JSON_CHARS, (c) => `${BACKSLASH}u${c.charCodeAt(0).toString(16).padStart(4, "0")}`);
}

/** schema.org BreadcrumbList from (name, path) pairs; paths are already localized. */
export function breadcrumbJsonLd(items: { name: string; path: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: item.name,
      item: absoluteUrl(item.path),
    })),
  };
}
