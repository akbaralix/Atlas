"use client";

import { useRouter } from "next/navigation";
import { saveLocalePreference } from "@/actions/profile";
import { createContext, useCallback, useContext, useMemo, useState, useTransition } from "react";
import {
  LOCALE_COOKIE,
  LOCALE_COOKIE_MAX_AGE,
  LOCALE_MANUAL_COOKIE,
  INTL_LOCALE,
  type Locale,
} from "./config";
import { loadDictionary, type Dictionary } from "./dictionaries";
import { isLocalizedPath, localizePath, splitLocale } from "./routing";

interface I18nContextValue {
  locale: Locale;
  t: Dictionary;
  setLocale: (locale: Locale) => void;
  isSwitching: boolean;
}

const I18nContext = createContext<I18nContextValue | null>(null);

export function I18nProvider({
  locale: initialLocale,
  dictionary,
  children,
}: {
  locale: Locale;
  dictionary: Dictionary;
  children: React.ReactNode;
}) {
  const router = useRouter();
  const [state, setState] = useState({ locale: initialLocale, t: dictionary });
  const [isSwitching, startTransition] = useTransition();

  // Keep in sync when the server sends a new dictionary (e.g. after refresh).
  const [synced, setSynced] = useState({ initialLocale, dictionary });
  if (synced.initialLocale !== initialLocale || synced.dictionary !== dictionary) {
    setSynced({ initialLocale, dictionary });
    setState({ locale: initialLocale, t: dictionary });
  }

  const setLocale = useCallback(
    (next: Locale) => {
      const secure = window.location.protocol === "https:" ? "; secure" : "";
      document.cookie = `${LOCALE_COOKIE}=${next}; path=/; max-age=${LOCALE_COOKIE_MAX_AGE}; samesite=lax${secure}`;
      document.cookie = `${LOCALE_MANUAL_COOKIE}=1; path=/; max-age=${LOCALE_COOKIE_MAX_AGE}; samesite=lax${secure}`;
      try {
        window.localStorage.setItem(LOCALE_COOKIE, next);
      } catch {
        /* storage unavailable */
      }
      // Public pages have one URL per language: load that URL. A full navigation
      // is used because the client router may reuse the page it already holds
      // for the rewritten path and keep the old language.
      const { path } = splitLocale(window.location.pathname);
      if (isLocalizedPath(path)) {
        const target = localizePath(path, next) + window.location.search + window.location.hash;
        saveLocalePreference(next)
          .catch(() => undefined)
          .finally(() => window.location.assign(target));
        return;
      }
      // Private pages re-render in place via a soft refresh that keeps client state.
      document.documentElement.lang = INTL_LOCALE[next].split("-")[0];
      loadDictionary(next).then((t) => {
        setState({ locale: next, t });
        startTransition(() => router.refresh());
        saveLocalePreference(next).catch(() => undefined);
      });
    },
    [router],
  );

  const value = useMemo(
    () => ({ locale: state.locale, t: state.t, setLocale, isSwitching }),
    [state, setLocale, isSwitching],
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nContextValue {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error("useI18n must be used inside <I18nProvider>");
  return ctx;
}

/** Returns a function that prefixes public paths with the active language. */
export function useLocalePath(): (path: string) => string {
  const { locale } = useI18n();
  return useCallback((path: string) => localizePath(path, locale), [locale]);
}
