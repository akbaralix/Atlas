export const LOCALES = ["en", "ru", "uz"] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = "en";

/** Cookie holding the active locale. */
export const LOCALE_COOKIE = "atlas-locale";
/** Set to "1" once the user picks a language manually; auto-detection never overrides it. */
export const LOCALE_MANUAL_COOKIE = "atlas-locale-manual";
export const LOCALE_COOKIE_MAX_AGE = 60 * 60 * 24 * 365;

/** BCP-47 tags used for Intl formatting. */
export const INTL_LOCALE: Record<Locale, string> = {
  en: "en-US",
  ru: "ru-RU",
  uz: "uz-Latn-UZ",
};

export const LOCALE_LABELS: Record<Locale, { native: string; short: string }> = {
  en: { native: "English", short: "EN" },
  ru: { native: "Русский", short: "RU" },
  uz: { native: "Oʻzbekcha", short: "UZ" },
};

export function isLocale(value: unknown): value is Locale {
  return typeof value === "string" && (LOCALES as readonly string[]).includes(value);
}

/** Countries where Russian is the default interface language. */
const RUSSIAN_SPEAKING_REGIONS = new Set(["RU", "BY", "KZ", "KG", "TJ", "MD", "AM", "AZ", "TM", "GE"]);

/**
 * Pick the initial locale from the visitor's region (when the hosting platform
 * provides a geo header) and browser Accept-Language. English is the fallback.
 */
export function detectLocale(country: string | null | undefined, acceptLanguage: string | null | undefined): Locale {
  const region = country?.toUpperCase();
  if (region === "UZ") return "uz";
  if (region && RUSSIAN_SPEAKING_REGIONS.has(region)) return "ru";

  if (acceptLanguage) {
    const preferred = acceptLanguage
      .split(",")
      .map((part) => {
        const [tag, ...params] = part.trim().split(";");
        const q = params.find((p) => p.trim().startsWith("q="));
        return { tag: tag.toLowerCase(), q: q ? Number(q.split("=")[1]) || 0 : 1 };
      })
      .filter((x) => x.tag)
      .sort((a, b) => b.q - a.q);
    for (const { tag } of preferred) {
      const lang = tag.split("-")[0];
      const sub = tag.split("-")[1]?.toUpperCase();
      if (lang === "uz" || sub === "UZ") return "uz";
      if (lang === "ru") return "ru";
      if (lang === "en") return "en";
    }
  }
  return DEFAULT_LOCALE;
}
