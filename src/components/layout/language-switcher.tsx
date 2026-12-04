"use client";

import { Check, Globe } from "lucide-react";
import { LOCALES, LOCALE_LABELS } from "@/lib/i18n/config";
import { useI18n } from "@/lib/i18n/provider";
import { cn } from "@/lib/utils";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export function LanguageSwitcher({ className, compact = false }: { className?: string; compact?: boolean }) {
  const { locale, setLocale, t } = useI18n();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        className={cn(
          "inline-flex h-9 items-center gap-1.5 rounded-lg px-2.5 text-[13px] font-medium text-muted transition-colors hover:bg-surface-2 hover:text-foreground data-[state=open]:bg-surface-2",
          className,
        )}
        aria-label={t.nav.language}
      >
        <Globe className="size-4" aria-hidden />
        {compact ? LOCALE_LABELS[locale].short : LOCALE_LABELS[locale].native}
      </DropdownMenuTrigger>
      <DropdownMenuContent className="min-w-40">
        <DropdownMenuLabel>{t.nav.language}</DropdownMenuLabel>
        {LOCALES.map((l) => (
          <DropdownMenuItem key={l} onSelect={() => l !== locale && setLocale(l)} lang={l}>
            <span className="w-6 text-xs font-semibold text-subtle">{LOCALE_LABELS[l].short}</span>
            <span className="flex-1">{LOCALE_LABELS[l].native}</span>
            {l === locale && <Check className="!text-primary" aria-hidden />}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/** Inline segmented control used on the settings page. */
export function LanguageSegmented() {
  const { locale, setLocale } = useI18n();
  return (
    <div className="inline-flex rounded-lg border border-border bg-surface p-1" role="radiogroup">
      {LOCALES.map((l) => (
        <button
          key={l}
          type="button"
          role="radio"
          aria-checked={l === locale}
          lang={l}
          onClick={() => l !== locale && setLocale(l)}
          className={cn(
            "rounded-md px-3.5 py-1.5 text-[13px] font-medium transition-colors",
            l === locale ? "bg-white text-foreground shadow-xs" : "text-muted hover:text-foreground",
          )}
        >
          {LOCALE_LABELS[l].native}
        </button>
      ))}
    </div>
  );
}
