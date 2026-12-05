import type { Metadata } from "next";
import { SearchX } from "lucide-react";
import { Suspense } from "react";
import { BackendNotice } from "@/components/marketplace/backend-notice";
import { MarketplaceFilters, MarketplaceSearch, MarketplaceToolbar } from "@/components/marketplace/marketplace-filters";
import { ProductCard } from "@/components/marketplace/product-card";
import { JsonLd } from "@/components/seo/json-ld";
import { EmptyState } from "@/components/ui/misc";
import { Pagination } from "@/components/ui/pagination";
import { CATEGORY_SLUGS, CURRENCIES, MARKETPLACE_PAGE_SIZE } from "@/lib/constants";
import { listSupplierCountries, searchProducts, type ProductFilters } from "@/lib/data/catalog";
import { isSupabaseConfigured } from "@/lib/env";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import { getI18n } from "@/lib/i18n/server";
import { localizePath } from "@/lib/i18n/routing";
import { breadcrumbJsonLd, pageMetadata } from "@/lib/seo";
import { firstParam, interpolate } from "@/lib/utils";

/** Only category and page produce distinct, indexable listings; other filters are noindex. */
const INDEXABLE_PARAMS = ["category", "page"];

function listingSeo(sp: Record<string, string | string[] | undefined>, t: Dictionary) {
  const raw = Object.fromEntries(Object.entries(sp).map(([k, v]) => [k, firstParam(v)])) as Record<string, string | undefined>;
  const category = (CATEGORY_SLUGS as readonly string[]).includes(raw.category ?? "") ? (raw.category as (typeof CATEGORY_SLUGS)[number]) : undefined;
  const page = Math.max(1, Math.floor(num(raw.page) ?? 1));
  const qs = new URLSearchParams();
  if (category) qs.set("category", category);
  if (page > 1) qs.set("page", String(page));
  const path = qs.size ? `/marketplace?${qs}` : "/marketplace";
  const filtered = Object.entries(raw).some(([k, v]) => v && !INDEXABLE_PARAMS.includes(k));
  return { category, categoryLabel: category ? t.categories[category] : undefined, page, path, filtered };
}

export async function generateMetadata({ searchParams }: PageProps<"/marketplace">): Promise<Metadata> {
  const [{ t, locale }, sp] = await Promise.all([getI18n(), searchParams]);
  const { categoryLabel, page, path, filtered } = listingSeo(sp, t);
  const pageSuffix = page > 1 ? ` — ${interpolate(t.seo.pageLabel, { page })}` : "";
  return pageMetadata({
    locale,
    path,
    title: (categoryLabel ? interpolate(t.seo.categoryTitle, { category: categoryLabel }) : t.seo.marketplaceTitle) + pageSuffix,
    description: categoryLabel ? interpolate(t.seo.categoryDescription, { category: categoryLabel }) : t.seo.marketplaceDescription,
    // Search, price, MOQ, sort and view combinations are near-duplicates.
    noindex: filtered,
  });
}

function num(v: string | undefined): number | undefined {
  if (!v) return undefined;
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 ? n : undefined;
}

export default async function MarketplacePage({ searchParams }: PageProps<"/marketplace">) {
  const { t, locale } = await getI18n();
  const sp = await searchParams;
  const raw = Object.fromEntries(Object.entries(sp).map(([k, v]) => [k, firstParam(v)])) as Record<string, string | undefined>;

  const sort = raw.sort === "price_asc" || raw.sort === "price_desc" ? raw.sort : "newest";
  const category = (CATEGORY_SLUGS as readonly string[]).includes(raw.category ?? "") ? raw.category : undefined;
  const country = raw.country && /^[A-Z]{2}$/.test(raw.country) ? raw.country : undefined;
  const currency = CURRENCIES.includes((raw.cur ?? "") as never) ? raw.cur : "USD";
  const page = Math.max(1, Math.floor(num(raw.page) ?? 1));
  const filters: ProductFilters = {
    q: raw.q?.slice(0, 100),
    category,
    country,
    maxMoq: num(raw.moq),
    minPrice: num(raw.min),
    maxPrice: num(raw.max),
    currency,
    sort,
    page,
    pageSize: MARKETPLACE_PAGE_SIZE,
  };
  const view = raw.view === "list" ? "list" : "grid";
  const categoryLabel = category ? t.categories[category as keyof Dictionary["categories"]] : undefined;
  const lp = (path: string) => localizePath(path, locale);
  const breadcrumbs = [
    { name: t.seo.home, path: lp("/") },
    { name: t.nav.marketplace, path: lp("/marketplace") },
    ...(category && categoryLabel ? [{ name: categoryLabel, path: lp(`/marketplace?category=${category}`) }] : []),
  ];

  const configured = isSupabaseConfigured();
  const [{ products, total }, countries] = configured
    ? await Promise.all([searchProducts(filters), listSupplierCountries()])
    : [{ products: [], total: 0 }, [] as string[]];
  const totalPages = Math.max(1, Math.ceil(total / MARKETPLACE_PAGE_SIZE));

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <JsonLd data={breadcrumbJsonLd(breadcrumbs)} />
      <div className="mb-8 flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
        <div className="max-w-xl">
          <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">{categoryLabel ?? t.marketplace.title}</h1>
          <p className="mt-2 text-[15px] text-muted">{t.marketplace.subtitle}</p>
        </div>
        <div className="w-full md:max-w-md">
          <Suspense>
            <MarketplaceSearch />
          </Suspense>
        </div>
      </div>

      {!configured && <BackendNotice t={t} className="mb-8" />}

      <div className="grid gap-6 lg:grid-cols-[260px_1fr] lg:gap-8">
        <Suspense>
          <MarketplaceFilters countries={countries} />
        </Suspense>
        <section aria-label={t.marketplace.title} className="min-w-0">
          <Suspense>
            <MarketplaceToolbar total={total} />
          </Suspense>
          {products.length === 0 ? (
            <div className="rounded-xl border border-dashed border-border-strong bg-white">
              <EmptyState icon={SearchX} title={t.marketplace.noResults} description={t.marketplace.noResultsDesc} />
            </div>
          ) : view === "list" ? (
            <div className="space-y-4">
              {products.map((p, i) => (
                <ProductCard key={p.id} product={p} t={t} locale={locale} variant="list" priority={i < 2} />
              ))}
            </div>
          ) : (
            <div className="stagger grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {products.map((p, i) => (
                <ProductCard key={p.id} product={p} t={t} locale={locale} priority={i < 3} />
              ))}
            </div>
          )}
          <Pagination
            page={Math.min(page, totalPages)}
            totalPages={totalPages}
            basePath={localizePath("/marketplace", locale)}
            params={raw}
            labels={{ previous: t.common.previous, next: t.common.next, page: t.common.page }}
          />
          {products.some((p) => p.is_demo) && <p className="mt-8 text-xs text-subtle">{t.common.sampleNotice}</p>}
        </section>
      </div>
    </div>
  );
}
