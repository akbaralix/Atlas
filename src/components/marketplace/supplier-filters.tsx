"use client";

import { Search } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/input";
import { compareNames, countryName } from "@/lib/i18n/format";
import { useI18n } from "@/lib/i18n/provider";
import { useQueryParams } from "./use-query-params";

export function SupplierFilters({ countries }: { countries: string[] }) {
  const { t, locale } = useI18n();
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
      className="flex flex-col gap-3 sm:flex-row"
      onSubmit={(e) => {
        e.preventDefault();
        setParams({ q: q.trim() || null });
      }}
    >
      <div className="relative flex-1">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-subtle" aria-hidden />
        <Input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t.suppliers.searchPlaceholder} aria-label={t.suppliers.searchPlaceholder} className="h-10 pl-9" />
      </div>
      <Select
        aria-label={t.marketplace.country}
        value={searchParams.get("country") ?? ""}
        onChange={(e) => setParams({ country: e.target.value })}
        className="h-10 sm:w-56"
      >
        <option value="">{t.suppliers.allCountries}</option>
        {countries
          .map((c) => ({ c, name: countryName(c, locale) }))
          .sort((a, b) => compareNames(a.name, b.name, locale))
          .map(({ c, name }) => (
            <option key={c} value={c}>
              {name}
            </option>
          ))}
      </Select>
      <Button type="submit" className="h-10">
        {t.common.search}
      </Button>
    </form>
  );
}
