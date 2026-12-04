import type { Locale } from "@/lib/i18n/config";
import type { Dictionary } from "./en";

const loaders: Record<Locale, () => Promise<Dictionary>> = {
  en: () => import("./en").then((m) => m.default),
  ru: () => import("./ru").then((m) => m.default),
  uz: () => import("./uz").then((m) => m.default),
};

export function loadDictionary(locale: Locale): Promise<Dictionary> {
  return loaders[locale]();
}

export type { Dictionary };
