import { ArrowLeft, Calendar, Factory, Globe, Mail, MapPin, PackageOpen } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ContactSupplierButton } from "@/components/marketplace/product-actions";
import { ProductCard } from "@/components/marketplace/product-card";
import { RfqDialog } from "@/components/marketplace/rfq-dialog";
import { JsonLd } from "@/components/seo/json-ld";
import { SampleBadge } from "@/components/ui/badge";
import { Avatar, EmptyState } from "@/components/ui/misc";
import { getSession } from "@/lib/auth";
import { getSupplier, searchProducts } from "@/lib/data/catalog";
import { countryName } from "@/lib/i18n/format";
import { localizePath } from "@/lib/i18n/routing";
import { getI18n } from "@/lib/i18n/server";
import { isOptimizableImage } from "@/lib/images";
import { absoluteUrl, breadcrumbJsonLd, isMeaningfulText, pageMetadata } from "@/lib/seo";
import { interpolate } from "@/lib/utils";

export async function generateMetadata({ params }: PageProps<"/suppliers/[supplierId]">): Promise<Metadata> {
  const [{ t, locale }, supplier] = await Promise.all([getI18n(), getSupplier((await params).supplierId)]);
  if (!supplier) return {};
  const location = [supplier.city, countryName(supplier.country, locale)].filter(Boolean).join(", ");
  const description =
    (supplier.description ?? "").trim().length >= 70
      ? (supplier.description as string)
      : interpolate(t.seo.supplierDescription, { supplier: supplier.name, location });
  const image = supplier.cover_url ?? supplier.logo_url;
  return pageMetadata({
    locale,
    path: `/suppliers/${supplier.id}`,
    title: `${supplier.name} — ${location}`,
    description,
    images: image ? [{ url: image, alt: supplier.name }] : undefined,
    noindex: supplier.is_demo,
  });
}

/** The supplier's website, only when it is a well-formed http(s) URL. */
function safeWebsite(url: string | null): string | null {
  if (!url) return null;
  try {
    const u = new URL(/^https?:\/\//i.test(url) ? url : `https://${url}`);
    return u.protocol === "https:" || u.protocol === "http:" ? u.toString() : null;
  } catch {
    return null;
  }
}

export default async function SupplierPage({ params }: PageProps<"/suppliers/[supplierId]">) {
  const { supplierId } = await params;
  const [{ t, locale }, supplier, session] = await Promise.all([getI18n(), getSupplier(supplierId), getSession()]);
  if (!supplier) notFound();
  const { products } = await searchProducts({ companyId: supplier.id, pageSize: 48 });
  const viewerRole = session.userId ? session.profile?.role ?? null : "anonymous";
  const isOwner = session.profile?.company_id === supplier.id;
  const loginNext = `/suppliers/${supplier.id}`;

  const facts = [
    { icon: MapPin, label: t.suppliers.location, value: [supplier.city, countryName(supplier.country, locale)].filter(Boolean).join(", ") },
    supplier.business_type && { icon: Factory, label: t.suppliers.businessType, value: t.businessTypes[supplier.business_type] },
    supplier.established_year && { icon: Calendar, label: t.suppliers.established, value: String(supplier.established_year) },
    supplier.production_capacity && { icon: PackageOpen, label: t.suppliers.capacity, value: supplier.production_capacity },
  ].filter(Boolean) as { icon: typeof MapPin; label: string; value: string }[];

  const lp = (path: string) => localizePath(path, locale);
  const supplierPath = lp(`/suppliers/${supplier.id}`);
  const website = safeWebsite(supplier.website);
  const breadcrumbs = [
    { name: t.seo.home, path: lp("/") },
    { name: t.nav.suppliers, path: lp("/suppliers") },
    { name: supplier.name, path: supplierPath },
  ];
  // Only what the supplier entered and this page shows.
  const organizationJsonLd = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: supplier.name,
    url: absoluteUrl(supplierPath),
    ...(isMeaningfulText(supplier.description) ? { description: supplier.description } : {}),
    ...(supplier.logo_url ? { logo: supplier.logo_url } : {}),
    ...(supplier.cover_url ? { image: supplier.cover_url } : {}),
    address: {
      "@type": "PostalAddress",
      addressCountry: supplier.country,
      ...(supplier.city ? { addressLocality: supplier.city } : {}),
    },
    ...(supplier.established_year ? { foundingDate: String(supplier.established_year) } : {}),
    ...(website ? { sameAs: [website] } : {}),
  };

  return (
    <div>
      <JsonLd data={breadcrumbJsonLd(breadcrumbs)} />
      {!supplier.is_demo && <JsonLd data={organizationJsonLd} />}
      <div className="relative h-44 overflow-hidden border-b border-border bg-gradient-to-br from-surface-2 to-surface sm:h-56">
        {supplier.cover_url && (
          <Image src={supplier.cover_url} alt="" fill preload sizes="100vw" className="object-cover" unoptimized={!isOptimizableImage(supplier.cover_url)} />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-navy/50 to-transparent" />
      </div>
      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="-mt-10 flex flex-col gap-5 sm:-mt-12 md:flex-row md:items-end md:justify-between">
          <div className="flex items-end gap-4">
            <Avatar name={supplier.name} src={supplier.logo_url} size={88} className="border-4 border-white shadow-elevated" />
            <div className="pb-1">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-[28px]">{supplier.name}</h1>
                {supplier.is_demo && <SampleBadge label={t.common.sample} />}
              </div>
              <p className="mt-1 flex items-center gap-1 text-sm text-muted">
                <MapPin className="size-3.5" aria-hidden /> {[supplier.city, countryName(supplier.country, locale)].filter(Boolean).join(", ")}
              </p>
            </div>
          </div>
          {!isOwner && (
            <div className="flex flex-col gap-2 sm:flex-row">
              <RfqDialog supplierCompanyId={supplier.id} supplierName={supplier.name} viewerRole={viewerRole} defaultCountry={session.company?.country} loginNext={loginNext} />
              <ContactSupplierButton supplierCompanyId={supplier.id} viewerRole={viewerRole} loginNext={loginNext} />
            </div>
          )}
        </div>

        <Link href={localizePath("/suppliers", locale)} className="mt-8 inline-flex items-center gap-1 text-[13px] text-muted hover:text-foreground">
          <ArrowLeft className="size-3.5" aria-hidden /> {t.nav.suppliers}
        </Link>

        <div className="mt-4 grid gap-8 pb-16 lg:grid-cols-[320px_1fr]">
          <aside className="space-y-5">
            <div className="rounded-xl border border-border bg-white p-5 shadow-card">
              <h2 className="text-sm font-semibold text-foreground">{t.suppliers.about}</h2>
              <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-muted">{supplier.description || t.common.notProvided}</p>
              <ul className="mt-5 space-y-3 border-t border-border pt-4">
                {facts.map((f) => (
                  <li key={f.label} className="flex gap-3 text-sm">
                    <f.icon className="mt-0.5 size-4 shrink-0 text-subtle" aria-hidden />
                    <div className="min-w-0">
                      <p className="text-xs text-subtle">{f.label}</p>
                      <p className="font-medium text-foreground [overflow-wrap:anywhere]">{f.value}</p>
                    </div>
                  </li>
                ))}
                {supplier.website && (
                  <li className="flex gap-3 text-sm">
                    <Globe className="mt-0.5 size-4 shrink-0 text-subtle" aria-hidden />
                    <div className="min-w-0">
                      <p className="text-xs text-subtle">{t.suppliers.website}</p>
                      <a href={supplier.website} target="_blank" rel="noopener noreferrer nofollow" className="font-medium text-primary hover:underline [overflow-wrap:anywhere]">
                        {supplier.website.replace(/^https?:\/\//, "")}
                      </a>
                    </div>
                  </li>
                )}
                {supplier.contact_email && (
                  <li className="flex gap-3 text-sm">
                    <Mail className="mt-0.5 size-4 shrink-0 text-subtle" aria-hidden />
                    <div className="min-w-0">
                      <p className="text-xs text-subtle">{t.suppliers.contactEmail}</p>
                      <a href={`mailto:${supplier.contact_email}`} className="font-medium text-primary hover:underline [overflow-wrap:anywhere]">
                        {supplier.contact_email}
                      </a>
                    </div>
                  </li>
                )}
              </ul>
            </div>
            {supplier.is_demo && <p className="text-xs text-subtle">{t.suppliers.sampleCompany}</p>}
          </aside>
          <section>
            <h2 className="text-lg font-semibold text-foreground">
              {t.suppliers.productsBy} <span className="text-sm font-normal text-muted">({products.length})</span>
            </h2>
            {products.length === 0 ? (
              <div className="mt-5 rounded-xl border border-dashed border-border-strong bg-white">
                <EmptyState icon={PackageOpen} title={t.suppliers.noProducts} />
              </div>
            ) : (
              <div className="stagger mt-5 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                {products.map((p) => (
                  <ProductCard key={p.id} product={p} t={t} locale={locale} />
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
