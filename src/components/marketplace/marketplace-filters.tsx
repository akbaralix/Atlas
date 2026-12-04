"use client";

import { LayoutGrid, List, Search, SlidersHorizontal, X } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input, Label, Select } from "@/components/ui/input";
import { CATEGORY_SLUGS, CURRENCIES } from "@/lib/constants";
import { compareNames, countryName, formatNumber } from "@/lib/i18n/format";
import { useI18n } from "@/lib/i18n/provider";
import { cn } from "@/lib/utils";
import { useQueryParams } from "./use-query-params";

const MOQ_PRESETS = [100, 300, 500, 1000, 2000, 5000];

export function MarketplaceSearch() {
  const { t } = useI18n();
  const { searchParams, setParams } = useQueryParams();
  const [q, setQ] = useState(searchParams.get("q") ?? "");
  const urlQ = searchParams.get("q") ?? "";
  const [syncedQ, setSyncedQ] = useState(urlQ);
  if (urlQ !== syncedQ) {
    setSyncedQ(urlQ);
    setQ(urlQ);
  }

  return (
    <form
      role="search"
      onSubmit={(e) => {
        e.preventDefault();
        setParams({ q: q.trim() || null });
      }}
      className="relative w-full"
    >
      <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-subtle" aria-hidden />
      <Input
        type="search"
        name="q"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder={t.marketplace.searchPlaceholder}
        aria-label={t.marketplace.searchPlaceholder}
        className="h-12 rounded-xl pl-10 pr-24 text-[15px] shadow-card"
      />
      <Button type="submit" size="sm" className="absolute right-2 top-1/2 h-9 -translate-y-1/2 px-4">
        {t.common.search}
      </Button>
    </form>
  );
}

export function MarketplaceFilters({ countries }: { countries: string[] }) {
  const { t, locale } = useI18n();
  const { searchParams, setParams, clear } = useQueryParams();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [minPrice, setMinPrice] = useState(searchParams.get("min") ?? "");
  const [maxPrice, setMaxPrice] = useState(searchParams.get("max") ?? "");
  const urlPrice = `${searchParams.get("min") ?? ""}|${searchParams.get("max") ?? ""}`;
  const [syncedPrice, setSyncedPrice] = useState(urlPrice);
  if (urlPrice !== syncedPrice) {
    setSyncedPrice(urlPrice);
    setMinPrice(searchParams.get("min") ?? "");
    setMaxPrice(searchParams.get("max") ?? "");
  }

  const active = ["q", "category", "country", "moq", "min", "max"].some((k) => searchParams.get(k));

  const body = (
    <div className="space-y-6">
      <div className="space-y-1.5">
        <Label htmlFor="f-category">{t.marketplace.category}</Label>
        <Select id="f-category" value={searchParams.get("category") ?? ""} onChange={(e) => setParams({ category: e.target.value })}>
          <option value="">{t.marketplace.allCategories}</option>
          {CATEGORY_SLUGS.map((slug) => (
            <option key={slug} value={slug}>
              {t.categories[slug]}
            </option>
          ))}
        </Select>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="f-country">{t.marketplace.country}</Label>
        <Select id="f-country" value={searchParams.get("country") ?? ""} onChange={(e) => setParams({ country: e.target.value })}>
          <option value="">{t.marketplace.allCountries}</option>
          {countries
            .map((c) => ({ c, name: countryName(c, locale) }))
            .sort((a, b) => compareNames(a.name, b.name, locale))
            .map(({ c, name }) => (
              <option key={c} value={c}>
                {name}
              </option>
            ))}
        </Select>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="f-moq">{t.marketplace.maxMoq}</Label>
        <Select id="f-moq" value={searchParams.get("moq") ?? ""} onChange={(e) => setParams({ moq: e.target.value })}>
          <option value="">{t.marketplace.anyMoq}</option>
          {MOQ_PRESETS.map((n) => (
            <option key={n} value={n}>
              ≤ {formatNumber(n, locale)}
            </option>
          ))}
        </Select>
      </div>
      <form
        className="space-y-1.5"
        onSubmit={(e) => {
          e.preventDefault();
          setParams({
            min: minPrice || null,
            max: maxPrice || null,
            cur: minPrice || maxPrice ? searchParams.get("cur") || "USD" : null,
          });
        }}
      >
        <Label htmlFor="f-min">{t.marketplace.priceRange}</Label>
        <div className="grid grid-cols-2 gap-2">
          <Input id="f-min" type="number" min={0} step="0.01" inputMode="decimal" placeholder={t.marketplace.min} value={minPrice} onChange={(e) => setMinPrice(e.target.value)} aria-label={t.marketplace.min} />
          <Input type="number" min={0} step="0.01" inputMode="decimal" placeholder={t.marketplace.max} value={maxPrice} onChange={(e) => setMaxPrice(e.target.value)} aria-label={t.marketplace.max} />
          <Select
            aria-label={t.rfq.currency}
            value={searchParams.get("cur") ?? "USD"}
            onChange={(e) => setParams({ cur: e.target.value, min: minPrice || null, max: maxPrice || null })}
            className="col-span-2"
          >
            {CURRENCIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </Select>
        </div>
        <p className="text-xs text-subtle">{t.marketplace.priceNote}</p>
        <Button type="submit" variant="secondary" size="sm" className="mt-1 w-full">
          {t.common.apply}
        </Button>
      </form>
      {active && (
        <Button variant="ghost" size="sm" className="w-full" onClick={() => clear(["view", "sort"])}>
          <X aria-hidden /> {t.marketplace.clearFilters}
        </Button>
      )}
    </div>
  );

  return (
    <>
      <div className="lg:hidden">
        <Button variant="secondary" onClick={() => setMobileOpen((o) => !o)} aria-expanded={mobileOpen} className="w-full">
          <SlidersHorizontal aria-hidden /> {t.marketplace.showFilters}
          {active && <span className="size-1.5 rounded-full bg-primary" aria-hidden />}
        </Button>
        <div className={cn("mt-3 rounded-2xl border border-border bg-white p-4 shadow-card", mobileOpen ? "block" : "hidden")}>{body}</div>
      </div>
      <aside className="hidden lg:block" aria-label={t.common.filters}>
        <div className="sticky top-24 rounded-2xl border border-border bg-white p-5 shadow-card">
          <h2 className="mb-5 flex items-center gap-2 text-sm font-semibold text-foreground">
            <span className="flex size-7 items-center justify-center rounded-lg bg-primary-soft text-primary"><SlidersHorizontal className="size-3.5" aria-hidden /></span> {t.common.filters}
          </h2>
          {body}
        </div>
      </aside>
    </>
  );
}

export function MarketplaceToolbar({ total }: { total: number }) {
  const { t, locale } = useI18n();
  const { searchParams, setParams, isPending } = useQueryParams();
  const view = searchParams.get("view") === "list" ? "list" : "grid";
  return (
    <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
      <p className={cn("text-sm text-muted transition-opacity", isPending && "opacity-50")} aria-live="polite">
        {total === 1 ? t.marketplace.resultsOne : t.marketplace.results.replace("{count}", formatNumber(total, locale))}
      </p>
      <div className="flex items-center gap-2">
        <Label htmlFor="sort" className="sr-only">
          {t.marketplace.sort}
        </Label>
        <Select id="sort" value={searchParams.get("sort") ?? "newest"} onChange={(e) => setParams({ sort: e.target.value === "newest" ? null : e.target.value })} className="h-9 w-auto min-w-44">
          <option value="newest">{t.marketplace.sortNewest}</option>
          <option value="price_asc">{t.marketplace.sortPriceAsc}</option>
          <option value="price_desc">{t.marketplace.sortPriceDesc}</option>
        </Select>
        <div className="hidden rounded-lg border border-border bg-white p-0.5 shadow-xs sm:flex" role="group">
          <ViewButton active={view === "grid"} label={t.marketplace.grid} onClick={() => setParams({ view: null }, { keepPage: true })} kind="grid" />
          <ViewButton active={view === "list"} label={t.marketplace.list} onClick={() => setParams({ view: "list" }, { keepPage: true })} kind="list" />
        </div>
      </div>
    </div>
  );
}

function ViewButton({ active, label, onClick, kind }: { active: boolean; label: string; onClick: () => void; kind: "grid" | "list" }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      aria-label={label}
      title={label}
      className={cn("flex size-8 items-center justify-center rounded-md transition-colors", active ? "bg-surface-2 text-foreground" : "text-subtle hover:text-foreground")}
    >
      {kind === "grid" ? <LayoutGrid className="size-4" aria-hidden /> : <List className="size-4" aria-hidden />}
    </button>
  );
}
