"use client";

import { Search } from "lucide-react";
import { useState } from "react";
import { Input, Select } from "@/components/ui/input";
import { useQueryParams } from "@/components/marketplace/use-query-params";
import { CUSTOMER_STATUSES } from "@/lib/constants";
import { useI18n } from "@/lib/i18n/provider";

export function CustomerFilters() {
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
    <div className="mb-4 flex flex-col gap-3 sm:flex-row">
      <form
        role="search"
        className="relative flex-1"
        onSubmit={(e) => {
          e.preventDefault();
          setParams({ q: q.trim() || null });
        }}
      >
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-subtle" aria-hidden />
        <Input type="search" value={q} onChange={(e) => setQ(e.target.value)} onBlur={() => q.trim() !== (searchParams.get("q") ?? "") && setParams({ q: q.trim() || null })} placeholder={t.crm.searchPlaceholder} aria-label={t.crm.searchPlaceholder} className="pl-9" />
      </form>
      <Select aria-label={t.crm.stage} value={searchParams.get("status") ?? ""} onChange={(e) => setParams({ status: e.target.value || null })} className="sm:w-52">
        <option value="">{t.crm.allStatuses}</option>
        {CUSTOMER_STATUSES.map((s) => (
          <option key={s} value={s}>
            {t.status.customer[s]}
          </option>
        ))}
        <option value="follow_up">{t.crm.followUpsDue}</option>
      </Select>
    </div>
  );
}
