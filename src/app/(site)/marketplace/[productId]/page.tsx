import { ArrowLeft, Building2, ChevronRight, EyeOff, Info, MapPin } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { after } from "next/server";
import { ContactSupplierButton, FavoriteButton } from "@/components/marketplace/product-actions";
import { ProductCard } from "@/components/marketplace/product-card";
import { ProductGallery } from "@/components/marketplace/product-gallery";
import { RfqDialog } from "@/components/marketplace/rfq-dialog";
import { JsonLd } from "@/components/seo/json-ld";
import { Badge, SampleBadge } from "@/components/ui/badge";
import { Avatar, DefinitionList, Notice } from "@/components/ui/misc";
import { getSession } from "@/lib/auth";
import { getProduct, searchProducts } from "@/lib/data/catalog";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import { countryName, formatNumber, formatPriceRange } from "@/lib/i18n/format";
import { localizePath } from "@/lib/i18n/routing";
import { getI18n } from "@/lib/i18n/server";
import { absoluteUrl, breadcrumbJsonLd, isMeaningfulText, pageMetadata, SITE_NAME } from "@/lib/seo";
import { createClient } from "@/lib/supabase/server";
import { interpolate } from "@/lib/utils";

export async function generateMetadata({ params }: PageProps<"/marketplace/[productId]">): Promise<Metadata> {
  const { productId } = await params;
  const [{ t, locale }, product] = await Promise.all([getI18n(), getProduct(productId)]);
  if (!product) return {};
  const supplier = product.company ? `${product.company.name}, ${countryName(product.company.country, locale)}` : SITE_NAME;
  const fallback = interpolate(t.seo.productDescription, {
    product: product.title,
    supplier,
    moq: `${formatNumber(product.moq, locale)} ${t.units[product.unit]}`,
  });
  // The supplier's own text when it says enough, otherwise a factual summary.
  const description = (product.description ?? "").trim().length >= 70 ? product.description : fallback;
  return pageMetadata({
    locale,
    path: `/marketplace/${product.id}`,
    title: product.company ? `${product.title} — ${product.company.name}` : product.title,
    description,
    images: product.images.slice(0, 4).map((img) => ({ url: img.url, alt: product.title })),
    // Sample listings and owner previews of unpublished products stay out of search.
    noindex: product.is_demo || product.status !== "published",
  });
}

export default async function ProductPage({ params }: PageProps<"/marketplace/[productId]">) {
  const { productId } = await params;
  const [{ t, locale }, product, session] = await Promise.all([getI18n(), getProduct(productId), getSession()]);
  if (!product) notFound();

  const viewerRole = session.userId ? session.profile?.role ?? null : "anonymous";
  const isOwner = Boolean(session.profile?.company_id && session.profile.company_id === product.company_id);
  const loginNext = `/marketplace/${product.id}`;

  let isSaved = false;
  if (session.userId && viewerRole === "buyer") {
    const supabase = await createClient();
    const { data } = await supabase.from("favorites").select("id").eq("user_id", session.userId).eq("product_id", product.id).maybeSingle();
    isSaved = Boolean(data);
    const userId = session.userId;
    // Record "recently viewed" after the response is sent.
    after(async () => {
      const client = await createClient();
      await client.from("product_views").upsert({ user_id: userId, product_id: product.id, viewed_at: new Date().toISOString() }, { onConflict: "user_id,product_id" });
    });
  }

  const related = product.category
    ? (await searchProducts({ category: product.category.slug, excludeId: product.id, pageSize: 4 }).catch(() => ({ products: [] }))).products
    : [];

  const categoryLabel = product.category ? t.categories[product.category.slug as keyof Dictionary["categories"]] ?? product.category.name : "—";
  const unit = t.units[product.unit];
  const specs = [
    { label: t.product.category, value: categoryLabel },
    { label: t.product.material, value: product.material || t.common.notProvided },
    { label: t.product.composition, value: product.composition || t.common.notProvided },
    { label: t.product.moq, value: `${formatNumber(product.moq, locale)} ${unit}` },
    { label: t.product.origin, value: product.country_of_origin ? countryName(product.country_of_origin, locale) : t.common.notProvided },
    ...(product.production_capacity ? [{ label: t.product.capacity, value: product.production_capacity }] : []),
  ];

  const lp = (path: string) => localizePath(path, locale);
  const productPath = lp(`/marketplace/${product.id}`);
  const supplierPath = product.company ? lp(`/suppliers/${product.company.id}`) : null;
  const breadcrumbs = [
    { name: t.seo.home, path: lp("/") },
    { name: t.nav.marketplace, path: lp("/marketplace") },
    ...(product.category ? [{ name: categoryLabel, path: lp(`/marketplace?category=${product.category.slug}`) }] : []),
    { name: product.title, path: productPath },
  ];
  // Facts shown on this page only: no ratings, reviews or stock claims.
  const productJsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.title,
    url: absoluteUrl(productPath),
    ...(isMeaningfulText(product.description) ? { description: product.description } : {}),
    ...(product.images.length ? { image: product.images.map((img) => img.url) } : {}),
    ...(product.category ? { category: categoryLabel } : {}),
    ...(product.material ? { material: product.material } : {}),
    ...(product.country_of_origin ? { countryOfOrigin: { "@type": "Country", name: countryName(product.country_of_origin, locale) } } : {}),
    offers: {
      "@type": "AggregateOffer",
      priceCurrency: product.currency,
      lowPrice: product.price_min,
      highPrice: product.price_max ?? product.price_min,
      url: absoluteUrl(productPath),
      eligibleQuantity: { "@type": "QuantitativeValue", minValue: product.moq, unitText: unit },
      ...(product.company && supplierPath
        ? { seller: { "@type": "Organization", name: product.company.name, url: absoluteUrl(supplierPath) } }
        : {}),
    },
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <JsonLd data={breadcrumbJsonLd(breadcrumbs)} />
      {!product.is_demo && product.status === "published" && <JsonLd data={productJsonLd} />}
      <nav aria-label="Breadcrumb" className="mb-6 flex items-center gap-1.5 text-[13px] text-muted">
        <Link href={localizePath("/marketplace", locale)} className="inline-flex items-center gap-1 hover:text-foreground">
          <ArrowLeft className="size-3.5" aria-hidden /> {t.nav.marketplace}
        </Link>
        {product.category && (
          <>
            <ChevronRight className="size-3.5 text-subtle" aria-hidden />
            <Link href={localizePath(`/marketplace?category=${product.category.slug}`, locale)} className="hover:text-foreground">
              {categoryLabel}
            </Link>
          </>
        )}
      </nav>

      {product.status !== "published" && (
        <Notice icon={EyeOff} tone="warning" className="mb-6">
          {t.product.draftNotice}
        </Notice>
      )}

      <div className="grid gap-10 lg:grid-cols-[1.15fr_1fr] lg:gap-14">
        <ProductGallery images={product.images} title={product.title} noImageLabel={t.product.noImage} />

        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="primary">{categoryLabel}</Badge>
            {product.is_demo && <SampleBadge label={t.common.sampleData} />}
          </div>
          <h1 className="mt-3 text-2xl font-semibold tracking-tight text-foreground sm:text-[30px] sm:leading-tight">{product.title}</h1>

          {product.company && (
            <Link href={localizePath(`/suppliers/${product.company.id}`, locale)} className="mt-3 inline-flex items-center gap-2 text-sm text-muted hover:text-foreground">
              <Building2 className="size-4" aria-hidden />
              <span className="font-medium text-foreground">{product.company.name}</span>
              <span aria-hidden>·</span>
              <MapPin className="size-3.5" aria-hidden />
              {countryName(product.company.country, locale)}
            </Link>
          )}

          <div className="mt-6 rounded-xl border border-border bg-surface/60 p-5">
            <p className="text-xs font-medium uppercase tracking-wide text-subtle">{t.product.price}</p>
            <p className="mt-1 text-2xl font-semibold tabular-nums text-foreground">
              {formatPriceRange(product.price_min, product.price_max, product.currency, locale)}{" "}
              <span className="text-sm font-normal text-muted">{interpolate(t.common.perUnit, { unit })}</span>
            </p>
            <p className="mt-1 text-sm text-muted">
              {t.product.moq}: <span className="font-medium text-foreground">{formatNumber(product.moq, locale)} {unit}</span>
            </p>
            <p className="mt-3 flex items-start gap-1.5 text-xs text-subtle">
              <Info className="mt-px size-3.5 shrink-0" aria-hidden /> {t.product.priceIndicative}
            </p>

            {!isOwner && product.company && (
              <div className="mt-5 flex flex-col gap-2 sm:flex-row">
                <RfqDialog
                  supplierCompanyId={product.company.id}
                  supplierName={product.company.name}
                  productId={product.id}
                  productName={product.title}
                  defaultUnit={product.unit}
                  defaultCurrency={product.currency}
                  defaultQuantity={product.moq}
                  viewerRole={viewerRole}
                  defaultCountry={session.company?.country}
                  loginNext={loginNext}
                  triggerProps={{ size: "lg", className: "flex-1" }}
                />
                <ContactSupplierButton
                  supplierCompanyId={product.company.id}
                  productId={product.id}
                  viewerRole={viewerRole}
                  loginNext={loginNext}
                  size="lg"
                  className="flex-1"
                />
                <FavoriteButton productId={product.id} initialSaved={isSaved} viewerRole={viewerRole} loginNext={loginNext} iconOnly className="size-11" />
              </div>
            )}
            {viewerRole === "supplier" && !isOwner && <p className="mt-3 text-xs text-muted">{t.product.supplierOnlyNotice}</p>}
          </div>

          {product.colors.length > 0 && (
            <div className="mt-6">
              <h2 className="text-sm font-semibold text-foreground">{t.product.colors}</h2>
              <ul className="mt-2.5 flex flex-wrap gap-2">
                {product.colors.map((c) => (
                  <li key={c} className="rounded-md border border-border bg-white px-2.5 py-1 text-[13px] text-foreground">
                    {c}
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="mt-6">
            <h2 className="text-sm font-semibold text-foreground">{t.product.specifications}</h2>
            <DefinitionList items={specs} className="mt-1" />
          </div>
        </div>
      </div>

      <div className="mt-12 grid gap-8 lg:grid-cols-[1.15fr_1fr] lg:gap-14">
        <section>
          <h2 className="text-lg font-semibold text-foreground">{t.product.description}</h2>
          <p className="mt-3 whitespace-pre-line text-[15px] leading-relaxed text-muted">{product.description || t.common.notProvided}</p>
          {product.is_demo && <p className="mt-4 text-xs text-subtle">{t.product.sampleListing}</p>}
        </section>
        {product.company && (
          <aside className="rounded-xl border border-border bg-white p-5 shadow-card">
            <p className="text-xs font-medium uppercase tracking-wide text-subtle">{t.product.supplier}</p>
            <div className="mt-3 flex items-center gap-3">
              <Avatar name={product.company.name} src={product.company.logo_url} size={44} />
              <div className="min-w-0">
                <p className="truncate font-semibold text-foreground">{product.company.name}</p>
                <p className="text-[13px] text-muted">{[product.company.city, countryName(product.company.country, locale)].filter(Boolean).join(", ")}</p>
              </div>
            </div>
            <Link href={localizePath(`/suppliers/${product.company.id}`, locale)} className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline">
              {t.product.visitSupplier} <ChevronRight className="size-4" aria-hidden />
            </Link>
          </aside>
        )}
      </div>

      {related.length > 0 && (
        <section className="mt-16 border-t border-border pt-10">
          <h2 className="text-lg font-semibold text-foreground">{t.product.related}</h2>
          <div className="stagger mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {related.map((p) => (
              <ProductCard key={p.id} product={p} t={t} locale={locale} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
