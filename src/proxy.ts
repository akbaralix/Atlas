import { NextResponse, type NextRequest } from "next/server";
import { isSupabaseConfigured } from "@/lib/env";
import { DEFAULT_LOCALE, detectLocale, isLocale, LOCALE_COOKIE, LOCALE_COOKIE_MAX_AGE, type Locale } from "@/lib/i18n/config";
import { isLocalizedPath, LOCALE_HEADER, localizePath, splitLocale } from "@/lib/i18n/routing";
import { updateSession } from "@/lib/supabase/proxy";

const PROTECTED_PREFIXES = ["/dashboard", "/onboarding"];
const AUTH_PAGES = ["/login", "/register"];

export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const isRead = request.method === "GET" || request.method === "HEAD";
  const cookieLocale = request.cookies.get(LOCALE_COOKIE)?.value;
  const { locale: urlLocale, path } = splitLocale(pathname);

  // --- Language-specific URLs ------------------------------------------------
  if (urlLocale && (urlLocale === DEFAULT_LOCALE || !isLocalizedPath(path))) {
    // "/en/..." -> "/..." (the default language has no prefix), and
    // "/ru/login" -> "/login" (private pages have no language versions).
    const url = request.nextUrl.clone();
    url.pathname = path;
    const res = NextResponse.redirect(url, urlLocale === DEFAULT_LOCALE ? 308 : 307);
    if (urlLocale !== DEFAULT_LOCALE) setLocaleCookie(res, urlLocale);
    return res;
  }

  let routeLocale: Locale | null = urlLocale;
  if (!urlLocale && isLocalizedPath(pathname)) {
    // Unprefixed public URL = English. Visitors who chose (or were detected
    // as) another language are sent to that language's own URL. Crawlers carry
    // no cookie and get the English page, so every version stays reachable.
    const preferred = isLocale(cookieLocale) ? cookieLocale : detectFromRequest(request);
    if (isRead && preferred !== DEFAULT_LOCALE) {
      const url = request.nextUrl.clone();
      const target = localizePath(pathname + search, preferred);
      const res = NextResponse.redirect(new URL(target, url), 307);
      res.headers.set("Vary", "Cookie, Accept-Language");
      if (!isLocale(cookieLocale)) setLocaleCookie(res, preferred);
      return res;
    }
    routeLocale = DEFAULT_LOCALE;
  }

  const rewriteUrl = urlLocale ? new URL(path + search, request.url) : null;
  // Built on demand so a Supabase cookie refresh keeps the rewrite and the locale header.
  const makeResponse = () => {
    const headers = new Headers(request.headers);
    if (routeLocale) headers.set(LOCALE_HEADER, routeLocale);
    else headers.delete(LOCALE_HEADER);
    return rewriteUrl ? NextResponse.rewrite(rewriteUrl, { request: { headers } }) : NextResponse.next({ request: { headers } });
  };

  // --- Auth session ------------------------------------------------------------
  let response = makeResponse();
  let user: { id: string } | null = null;
  if (isSupabaseConfigured()) {
    const result = await updateSession(request, makeResponse);
    response = result.response;
    user = result.user;
  }

  const isProtected = PROTECTED_PREFIXES.some((p) => pathname === p || pathname.startsWith(`${p}/`));
  if (isProtected && !user) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.search = `?next=${encodeURIComponent(pathname + search)}`;
    response = redirectWithCookies(url, response);
  } else if (user && AUTH_PAGES.includes(pathname)) {
    const url = request.nextUrl.clone();
    url.pathname = "/dashboard";
    url.search = "";
    response = redirectWithCookies(url, response);
  }

  // Keep the cookie in step with a language URL the visitor opened, so private
  // pages (dashboard, sign-in) continue in the same language. On the first visit
  // without one, detect the language once; a manual choice later overrides it.
  // Only real page loads count: server actions (POST) and router prefetches
  // also hit language URLs and must not undo a language the user just chose.
  const isPageLoad = isRead && !request.headers.has("next-router-prefetch");
  if (urlLocale && urlLocale !== cookieLocale) {
    if (isPageLoad) setLocaleCookie(response, urlLocale);
  } else if (!isLocale(cookieLocale)) {
    setLocaleCookie(response, routeLocale ?? detectFromRequest(request));
  }

  return response;
}

function detectFromRequest(request: NextRequest): Locale {
  const country =
    request.headers.get("x-vercel-ip-country") ?? request.headers.get("cf-ipcountry") ?? request.headers.get("x-country-code");
  return detectLocale(country, request.headers.get("accept-language"));
}

function setLocaleCookie(response: NextResponse, locale: Locale) {
  response.cookies.set(LOCALE_COOKIE, locale, { path: "/", maxAge: LOCALE_COOKIE_MAX_AGE, sameSite: "lax" });
}

function redirectWithCookies(url: URL, from: NextResponse) {
  const redirect = NextResponse.redirect(url);
  from.cookies.getAll().forEach((c) => redirect.cookies.set(c));
  return redirect;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|sitemap.xml|robots.txt|manifest.webmanifest|.*\\.(?:svg|png|jpg|jpeg|gif|webp|avif|ico|woff2?|xml|txt)$).*)",
  ],
};
