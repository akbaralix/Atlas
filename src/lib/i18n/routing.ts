import { DEFAULT_LOCALE, isLocale, LOCALES, type Locale } from "./config";

/**
 * Language-specific URLs for the public, indexable part of the site.
 *
 *   English (default):  /marketplace/123
 *   Russian:            /ru/marketplace/123
 *   Uzbek:              /uz/marketplace/123
 *
 * Only public pages get a locale prefix. Private areas (dashboard, auth) keep
 * plain URLs, use the cookie locale and are never indexed.
 */
export const LOCALIZED_PREFIXES = ["/marketplace", "/suppliers"] as const;

/** Request header the proxy sets with the locale taken from the URL. */
export const LOCALE_HEADER = "x-atlas-locale";

/** True for a path (without locale prefix, query or hash) that has per-language URLs. */
export function isLocalizedPath(path: string): boolean {
  const p = path.split(/[?#]/)[0] || "/";
  return p === "/" || LOCALIZED_PREFIXES.some((prefix) => p === prefix || p.startsWith(`${prefix}/`));
}

/** Split "/ru/marketplace" into { locale: "ru", path: "/marketplace" }. */
export function splitLocale(pathname: string): { locale: Locale | null; path: string } {
  const [, first, ...rest] = pathname.split("/");
  if (isLocale(first)) return { locale: first, path: `/${rest.join("/")}` };
  return { locale: null, path: pathname || "/" };
}

/**
 * Prefix a public path with its locale ("/marketplace?x=1" -> "/ru/marketplace?x=1").
 * Paths outside the localized area are returned unchanged.
 */
export function localizePath(path: string, locale: Locale): string {
  if (!path.startsWith("/") || !isLocalizedPath(path)) return path;
  if (locale === DEFAULT_LOCALE) return path;
  const i = path.search(/[?#]/);
  const pathname = i === -1 ? path : path.slice(0, i);
  const suffix = i === -1 ? "" : path.slice(i);
  return `/${locale}${pathname === "/" ? "" : pathname}${suffix}`;
}

/** Every language version of a public path, keyed by locale. */
export function localeVariants(path: string): Record<Locale, string> {
  return Object.fromEntries(LOCALES.map((l) => [l, localizePath(path, l)])) as Record<Locale, string>;
}
