import { INTL_LOCALE, type Locale } from "./config";
import { COUNTRY_NAMES_UZ } from "./country-names-uz";

function tag(locale: Locale) {
  return INTL_LOCALE[locale];
}

/**
 * Locale tag for numbers. Browsers ship different ICU data for Uzbek (Chrome
 * prints "1,000" while Node prints "1 000"), which breaks hydration. Russian
 * number formatting uses the same separators as the Uzbek standard (space for
 * thousands, comma for decimals) and is identical on server and client.
 */
function numberTag(locale: Locale) {
  return locale === "uz" ? INTL_LOCALE.ru : INTL_LOCALE[locale];
}

/** Money with an explicit ISO currency code (never converted between currencies). */
export function formatMoney(amount: number | string | null | undefined, currency: string, locale: Locale): string {
  if (amount === null || amount === undefined || amount === "") return "—";
  const value = typeof amount === "string" ? Number(amount) : amount;
  if (!Number.isFinite(value)) return "—";
  return new Intl.NumberFormat(numberTag(locale), {
    style: "currency",
    currency,
    currencyDisplay: "code",
    minimumFractionDigits: currency === "UZS" ? 0 : 2,
    maximumFractionDigits: currency === "UZS" ? 0 : 2,
  }).format(value);
}

/** Price range such as "USD 2.10 – 2.80". */
export function formatPriceRange(min: number | string, max: number | string | null, currency: string, locale: Locale): string {
  const lo = Number(min);
  const hi = max === null || max === undefined ? null : Number(max);
  if (hi === null || hi === lo) return formatMoney(lo, currency, locale);
  const digits = currency === "UZS" ? 0 : 2;
  const num = new Intl.NumberFormat(numberTag(locale), { minimumFractionDigits: digits, maximumFractionDigits: digits });
  return `${formatMoney(lo, currency, locale)} – ${num.format(hi)}`;
}

export function formatNumber(value: number | string | null | undefined, locale: Locale, maxFractionDigits = 2): string {
  if (value === null || value === undefined || value === "") return "—";
  return new Intl.NumberFormat(numberTag(locale), { maximumFractionDigits: maxFractionDigits }).format(Number(value));
}

/** Dates stored as YYYY-MM-DD are formatted without timezone shifts. */
export function formatDate(value: string | Date | null | undefined, locale: Locale, style: "medium" | "short" = "medium"): string {
  if (!value) return "—";
  const date =
    typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value)
      ? new Date(`${value}T12:00:00Z`)
      : new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  const timeZone = typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value) ? "UTC" : undefined;
  if (locale === "uz") return uzDate(date, style, timeZone);
  return new Intl.DateTimeFormat(tag(locale), { dateStyle: style, timeZone }).format(date);
}

export function formatDateTime(value: string | Date | null | undefined, locale: Locale): string {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  if (locale === "uz") return `${uzDate(date, "medium")}, ${uzTime(date)}`;
  return new Intl.DateTimeFormat(tag(locale), { dateStyle: "medium", timeStyle: "short" }).format(date);
}

export function formatTime(value: string | Date, locale: Locale): string {
  if (locale === "uz") return uzTime(new Date(value));
  return new Intl.DateTimeFormat(tag(locale), { timeStyle: "short" }).format(new Date(value));
}

// Uzbek dates are assembled by hand in the CLDR pattern ("5-yan, 2026",
// "05/01/26", "13:07"): browsers without Uzbek data would otherwise print a
// different string than the server and break hydration.
const UZ_MONTHS = ["yan", "fev", "mar", "apr", "may", "iyn", "iyl", "avg", "sen", "okt", "noy", "dek"];

function calendarParts(date: Date, timeZone?: string) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "numeric",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);
  const get = (type: Intl.DateTimeFormatPartTypes) => parts.find((p) => p.type === type)?.value ?? "";
  return { year: get("year"), month: Number(get("month")), day: Number(get("day")), hour: get("hour").padStart(2, "0"), minute: get("minute").padStart(2, "0") };
}

function uzDate(date: Date, style: "medium" | "short", timeZone?: string): string {
  const p = calendarParts(date, timeZone);
  const pad = (n: number) => String(n).padStart(2, "0");
  return style === "short" ? `${pad(p.day)}/${pad(p.month)}/${p.year.slice(-2)}` : `${p.day}-${UZ_MONTHS[p.month - 1]}, ${p.year}`;
}

function uzTime(date: Date): string {
  const p = calendarParts(date);
  return `${p.hour}:${p.minute}`;
}

/** Sort comparator for localized names that gives the same order on server and client. */
export function compareNames(a: string, b: string, locale: Locale): number {
  // No Uzbek collation data in some browsers: use the root order for Uzbek.
  return a.localeCompare(b, locale === "uz" ? "en" : tag(locale));
}

/** "3 days ago", "in 2 hours" — localized by Intl.RelativeTimeFormat. */
export function formatRelative(value: string | Date | null | undefined, locale: Locale, now: number = Date.now()): string {
  if (!value) return "—";
  const diffSec = Math.round((new Date(value).getTime() - now) / 1000);
  const rtf = new Intl.RelativeTimeFormat(tag(locale), { numeric: "auto" });
  const abs = Math.abs(diffSec);
  if (abs < 60) return rtf.format(diffSec, "second");
  if (abs < 3600) return rtf.format(Math.round(diffSec / 60), "minute");
  if (abs < 86400) return rtf.format(Math.round(diffSec / 3600), "hour");
  if (abs < 86400 * 30) return rtf.format(Math.round(diffSec / 86400), "day");
  if (abs < 86400 * 365) return rtf.format(Math.round(diffSec / (86400 * 30)), "month");
  return rtf.format(Math.round(diffSec / (86400 * 365)), "year");
}

/** Localized country name from an ISO 3166-1 alpha-2 code. */
export function countryName(code: string | null | undefined, locale: Locale): string {
  if (!code) return "—";
  if (locale === "uz" && COUNTRY_NAMES_UZ[code]) return COUNTRY_NAMES_UZ[code];
  try {
    return new Intl.DisplayNames([tag(locale), "en"], { type: "region" }).of(code) ?? code;
  } catch {
    return code;
  }
}

/** Days from today (UTC date) to a YYYY-MM-DD date. Negative = past. */
export function daysUntil(date: string | null | undefined): number | null {
  if (!date) return null;
  const today = new Date();
  const t = Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate());
  const d = new Date(`${date}T00:00:00Z`).getTime();
  return Math.round((d - t) / 86400000);
}

export function todayISO(): string {
  return new Date().toISOString().slice(0, 10);
}
