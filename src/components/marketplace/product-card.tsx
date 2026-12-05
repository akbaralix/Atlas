import { ArrowRight, MapPin, Package } from "lucide-react";
import Link from "next/link";
import { SampleBadge } from "@/components/ui/badge";
import type { Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import { countryName, formatNumber, formatPriceRange } from "@/lib/i18n/format";
import type { ProductWithRelations } from "@/lib/types";
import { localizePath } from "@/lib/i18n/routing";
import { cn, interpolate } from "@/lib/utils";
import { ProductImage } from "./product-image";

export function ProductCard({
  product,
  t,
  locale,
  variant = "grid",
  priority,
}: {
  product: ProductWithRelations;
  t: Dictionary;
  locale: Locale;
  variant?: "grid" | "list";
  priority?: boolean;
}) {
  const href = localizePath(`/marketplace/${product.id}`, locale);
  const categoryLabel = product.category ? t.categories[product.category.slug as keyof Dictionary["categories"]] ?? product.category.name : null;
  const price = formatPriceRange(product.price_min, product.price_max, product.currency, locale);
  const unit = t.units[product.unit];
  const cover = product.images[0]?.url;

  if (variant === "list") {
    return (
      <article className="group flex flex-col overflow-hidden rounded-2xl border border-border bg-white shadow-card transition-all duration-500 ease-spring hover:border-primary/20 hover:shadow-elevated sm:flex-row">
        <Link href={href} className="relative block aspect-[4/3] shrink-0 overflow-hidden bg-surface sm:aspect-auto sm:w-64" tabIndex={-1} aria-hidden>
          <ProductImage src={cover} alt={product.title} sizes="(min-width: 640px) 256px, 100vw" className="transition-transform duration-500 group-hover:scale-[1.03]" noImageLabel={t.product.noImage} />
          {product.is_demo && <SampleBadge label={t.common.sample} className="absolute left-3 top-3" />}
        </Link>
        <div className="flex min-w-0 flex-1 flex-col gap-3 p-5">
          <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
            {categoryLabel && <span className="font-medium text-primary">{categoryLabel}</span>}
          </div>
          <h3 className="text-base font-semibold leading-snug text-foreground">
            <Link href={href} className="hover:underline underline-offset-2">{product.title}</Link>
          </h3>
          {product.description && <p className="line-clamp-2 text-sm leading-relaxed text-muted">{product.description}</p>}
          <SupplierLine product={product} locale={locale} />
          <div className="mt-auto flex flex-wrap items-end justify-between gap-4 border-t border-border pt-3">
            <PriceBlock price={price} unit={unit} moq={product.moq} t={t} locale={locale} />
            <Link href={href} className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border bg-white px-3.5 text-sm font-medium text-foreground shadow-xs transition-colors hover:bg-surface">
              {t.marketplace.viewDetails} <ArrowRight className="size-4" aria-hidden />
            </Link>
          </div>
        </div>
      </article>
    );
  }

  return (
    <article className="group flex flex-col rounded-2xl border border-border bg-white p-2 shadow-card transition-all duration-500 ease-spring hover:-translate-y-1 hover:border-primary/20 hover:shadow-elevated">
      <Link href={href} className="relative block aspect-[4/3] overflow-hidden rounded-xl bg-surface" tabIndex={-1} aria-hidden>
        <ProductImage
          src={cover}
          alt={product.title}
          priority={priority}
          sizes="(min-width: 1280px) 300px, (min-width: 768px) 33vw, (min-width: 640px) 50vw, 100vw"
          className="transition-transform duration-500 group-hover:scale-[1.03]"
          noImageLabel={t.product.noImage}
        />
        {categoryLabel && (
          <span className="absolute left-2.5 top-2.5 rounded-full bg-white/90 px-2.5 py-1 text-[11px] font-semibold text-foreground shadow-xs backdrop-blur">{categoryLabel}</span>
        )}
        {product.is_demo && <SampleBadge label={t.common.sample} className="absolute right-2.5 top-2.5" />}
      </Link>
      <div className="flex flex-1 flex-col px-2.5 pb-2 pt-3.5">
        <h3 className="line-clamp-2 min-h-[2.75rem] text-[15px] font-semibold leading-snug text-foreground">
          <Link href={href} className="hover:underline underline-offset-2">{product.title}</Link>
        </h3>
        <SupplierLine product={product} locale={locale} className="mt-2" />
        <div className="mt-4 flex flex-1 items-end justify-between gap-3 border-t border-border pt-3">
          <PriceBlock price={price} unit={unit} moq={product.moq} t={t} locale={locale} />
        </div>
        <Link
          href={href}
          className="mt-4 inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-xl bg-surface text-sm font-medium text-foreground transition-colors group-hover:bg-primary group-hover:text-white"
        >
          {t.marketplace.viewDetails} <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
        </Link>
      </div>
    </article>
  );
}

function SupplierLine({ product, locale, className }: { product: ProductWithRelations; locale: Locale; className?: string }) {
  if (!product.company) return null;
  return (
    <div className={cn("flex min-w-0 items-center gap-1.5 text-[13px] text-muted", className)}>
      <span className="truncate font-medium text-foreground/80">{product.company.name}</span>
      <span className="text-border-strong" aria-hidden>·</span>
      <span className="inline-flex shrink-0 items-center gap-1">
        <MapPin className="size-3.5" aria-hidden />
        {countryName(product.company.country, locale)}
      </span>
    </div>
  );
}

function PriceBlock({ price, unit, moq, t, locale }: { price: string; unit: string; moq: number; t: Dictionary; locale: Locale }) {
  return (
    <div className="min-w-0">
      <p className="text-[15px] font-semibold tabular-nums text-foreground">
        {price} <span className="text-xs font-normal text-muted">{interpolate(t.common.perUnit, { unit })}</span>
      </p>
      <p className="mt-0.5 inline-flex items-center gap-1 text-xs text-muted">
        <Package className="size-3.5" aria-hidden />
        {t.marketplace.moq}: <span className="font-medium tabular-nums text-foreground/80">{formatNumber(moq, locale)} {unit}</span>
      </p>
    </div>
  );
}
