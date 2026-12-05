import type { Metadata } from "next";
import { Building2 } from "lucide-react";
import { Suspense } from "react";
import { BackendNotice } from "@/components/marketplace/backend-notice";
import { SupplierCard } from "@/components/marketplace/supplier-card";
import { SupplierFilters } from "@/components/marketplace/supplier-filters";
import { JsonLd } from "@/components/seo/json-ld";
import { EmptyState } from "@/components/ui/misc";
import { listSupplierCountries, listSuppliers } from "@/lib/data/catalog";
import { isSupabaseConfigured } from "@/lib/env";
import { countryName } from "@/lib/i18n/format";
import { localizePath } from "@/lib/i18n/routing";
import { getI18n } from "@/lib/i18n/server";
import { breadcrumbJsonLd, pageMetadata } from "@/lib/seo";
import { firstParam, interpolate } from "@/lib/utils";

function parseCountry(value: string | undefined): string | undefined {
  return value && /^[A-Z]{2}$/.test(value) ? value : undefined;
}

export async function generateMetadata({ searchParams }: PageProps<"/suppliers">): Promise<Metadata> {
  const [{ t, locale }, sp] = await Promise.all([getI18n(), searchParams]);
  const country = parseCountry(firstParam(sp.country));
  const countryLabel = country ? countryName(country, locale) : null;
  return pageMetadata({
    locale,
    path: country ? `/suppliers?country=${country}` : "/suppliers",
    title: countryLabel ? interpolate(t.seo.suppliersCountryTitle, { country: countryLabel }) : t.seo.suppliersTitle,
    description: countryLabel ? interpolate(t.seo.suppliersCountryDescription, { country: countryLabel }) : t.seo.suppliersDescription,
    // Name searches are not separate pages; country directories are.
    noindex: Boolean(firstParam(sp.q)),
  });
}

export default async function SuppliersPage({ searchParams }: PageProps<"/suppliers">) {
  const { t, locale } = await getI18n();
  const sp = await searchParams;
  const q = firstParam(sp.q)?.slice(0, 100);
  const country = parseCountry(firstParam(sp.country));
  const countryLabel = country ? countryName(country, locale) : null;
  const breadcrumbs = [
    { name: t.seo.home, path: localizePath("/", locale) },
    { name: t.nav.suppliers, path: localizePath("/suppliers", locale) },
    ...(country && countryLabel ? [{ name: countryLabel, path: localizePath(`/suppliers?country=${country}`, locale) }] : []),
  ];
  const configured = isSupabaseConfigured();
  const [suppliers, countries] = configured ? await Promise.all([listSuppliers({ q, country }), listSupplierCountries()]) : [[], []];

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <JsonLd data={breadcrumbJsonLd(breadcrumbs)} />
      <div className="max-w-xl">
        <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
          {countryLabel ? interpolate(t.seo.suppliersCountryTitle, { country: countryLabel }) : t.suppliers.title}
        </h1>
        <p className="mt-2 text-[15px] text-muted">{t.suppliers.subtitle}</p>
      </div>
      <div className="mt-8">
        <Suspense>
          <SupplierFilters countries={countries} />
        </Suspense>
      </div>
      {!configured && <BackendNotice t={t} className="mt-8" />}
      {configured && suppliers.length === 0 ? (
        <div className="mt-8 rounded-xl border border-dashed border-border-strong bg-white">
          <EmptyState icon={Building2} title={t.suppliers.noResults} description={t.suppliers.noResultsDesc} />
        </div>
      ) : (
        <div className="stagger mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {suppliers.map((s) => (
            <SupplierCard key={s.id} supplier={s} t={t} locale={locale} />
          ))}
        </div>
      )}
      {suppliers.some((s) => s.is_demo) && <p className="mt-8 text-xs text-subtle">{t.common.sampleNotice}</p>}
    </div>
  );
}
