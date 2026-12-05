import { ArrowUpRight, Boxes, MapPin } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { SampleBadge } from "@/components/ui/badge";
import { Avatar } from "@/components/ui/misc";
import type { SupplierSummary } from "@/lib/data/catalog";
import type { Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import { countryName } from "@/lib/i18n/format";
import { isOptimizableImage } from "@/lib/images";
import { localizePath } from "@/lib/i18n/routing";
import { interpolate } from "@/lib/utils";

export function SupplierCard({ supplier, t, locale }: { supplier: SupplierSummary; t: Dictionary; locale: Locale }) {
  const href = localizePath(`/suppliers/${supplier.id}`, locale);
  return (
    <article className="group relative flex flex-col overflow-hidden rounded-2xl border border-border bg-white shadow-card transition-all duration-500 ease-spring hover:-translate-y-1 hover:border-primary/20 hover:shadow-elevated">
      <div className="relative h-28 overflow-hidden bg-gradient-to-br from-primary/20 via-primary-2/15 to-primary-soft">
        {!supplier.cover_image && <div className="bg-dots absolute inset-0 opacity-60" aria-hidden />}
        {supplier.cover_image && (
          <Image
            src={supplier.cover_image}
            alt=""
            fill
            sizes="(min-width: 1024px) 400px, 100vw"
            className="object-cover opacity-90 transition-transform duration-500 group-hover:scale-[1.03]"
            unoptimized={!isOptimizableImage(supplier.cover_image)}
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-navy/30 to-transparent" />
        {supplier.is_demo && <SampleBadge label={t.common.sample} className="absolute right-3 top-3" />}
      </div>
      <div className="relative flex flex-1 flex-col px-5 pb-5">
        <div className="-mt-7 mb-3">
          <Avatar name={supplier.name} src={supplier.logo_url} size={56} className="rounded-xl border-[3px] border-white shadow-elevated" />
        </div>
        <h3 className="text-[15px] font-semibold text-foreground">
          <Link href={href} className="after:absolute after:inset-0 focus-visible:outline-none">
            {supplier.name}
          </Link>
        </h3>
        <p className="mt-1 flex items-center gap-1 text-[13px] text-muted">
          <MapPin className="size-3.5" aria-hidden />
          {[supplier.city, countryName(supplier.country, locale)].filter(Boolean).join(", ")}
        </p>
        {supplier.description && <p className="mt-3 line-clamp-2 text-[13px] leading-relaxed text-muted">{supplier.description}</p>}
        <div className="mt-auto flex items-center justify-between pt-4 text-[13px]">
          <span className="inline-flex items-center gap-1.5 text-muted">
            <Boxes className="size-4" aria-hidden />
            {interpolate(t.suppliers.productsCount, { count: supplier.product_count })}
          </span>
          <span className="inline-flex items-center gap-1 font-medium text-primary">
            {t.suppliers.viewProfile} <ArrowUpRight className="size-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden />
          </span>
        </div>
      </div>
    </article>
  );
}
