import { cookies, headers } from "next/headers";
import { cache } from "react";
import { DEFAULT_LOCALE, detectLocale, isLocale, type Locale } from "./config";
import { LOCALE_COOKIE } from "./config";
import { loadDictionary, type Dictionary } from "./dictionaries";
import { LOCALE_HEADER } from "./routing";

/**
 * Active locale for this request: the language in the URL (public pages, set
 * by the proxy), then the cookie (set by the user or by the proxy), then detection.
 */
export const getLocale = cache(async (): Promise<Locale> => {
  const fromUrl = (await headers()).get(LOCALE_HEADER);
  if (isLocale(fromUrl)) return fromUrl;
  const cookieStore = await cookies();
  const fromCookie = cookieStore.get(LOCALE_COOKIE)?.value;
  if (isLocale(fromCookie)) return fromCookie;
  const h = await headers();
  const country = h.get("x-vercel-ip-country") ?? h.get("cf-ipcountry") ?? h.get("x-country-code");
  return detectLocale(country, h.get("accept-language")) ?? DEFAULT_LOCALE;
});

export const getDictionary = cache(async (): Promise<Dictionary> => loadDictionary(await getLocale()));

export async function getI18n() {
  const [locale, t] = await Promise.all([getLocale(), getDictionary()]);
  return { locale, t };
}
