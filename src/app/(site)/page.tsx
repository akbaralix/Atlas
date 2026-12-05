import {
  ArrowRight,
  Building2,
  Check,
  CheckCircle2,
  ClipboardList,
  FileText,
  Globe2,
  Handshake,
  LayoutGrid,
  PackageCheck,
  Repeat,
  Search,
  Users,
} from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { BackendNotice } from "@/components/marketplace/backend-notice";
import { ProductCard } from "@/components/marketplace/product-card";
import { SupplierCard } from "@/components/marketplace/supplier-card";
import { JsonLd } from "@/components/seo/json-ld";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/misc";
import { listSuppliers, searchProducts } from "@/lib/data/catalog";
import { isSupabaseConfigured } from "@/lib/env";
import { localizePath } from "@/lib/i18n/routing";
import { getI18n } from "@/lib/i18n/server";
import { absoluteUrl, pageMetadata, SITE_NAME } from "@/lib/seo";
import { cn } from "@/lib/utils";

const HERO_IMAGE = "https://images.unsplash.com/photo-1604176354204-9268737828e4?auto=format&fit=crop&w=1600&q=80";
const HERO_SIDE_IMAGE = "https://images.unsplash.com/photo-1612423284934-2850a4ea6b0f?auto=format&fit=crop&w=900&q=80";
const FACTORY_IMAGE = "https://images.unsplash.com/photo-1742280924174-02fce8662acb?auto=format&fit=crop&w=1400&q=80";

export async function generateMetadata(): Promise<Metadata> {
  const { t, locale } = await getI18n();
  return pageMetadata({ locale, path: "/", title: t.seo.homeTitle, description: t.seo.homeDescription, absoluteTitle: true });
}

export default async function LandingPage() {
  const { t, locale } = await getI18n();
  const lp = (p: string) => localizePath(p, locale);
  const configured = isSupabaseConfigured();
  const [{ products }, suppliers] = configured
    ? await Promise.all([searchProducts({ pageSize: 8 }).catch(() => ({ products: [], total: 0 })), listSuppliers({ limit: 6 }).catch(() => [])])
    : [{ products: [] }, []];

  const values = [
    { icon: LayoutGrid, title: t.landing.value1Title, desc: t.landing.value1Desc },
    { icon: ClipboardList, title: t.landing.value2Title, desc: t.landing.value2Desc },
    { icon: Users, title: t.landing.value3Title, desc: t.landing.value3Desc },
    { icon: PackageCheck, title: t.landing.value4Title, desc: t.landing.value4Desc },
  ];
  const steps = [
    { icon: Building2, title: t.landing.step1Title, desc: t.landing.step1Desc },
    { icon: LayoutGrid, title: t.landing.step2Title, desc: t.landing.step2Desc },
    { icon: Globe2, title: t.landing.step3Title, desc: t.landing.step3Desc },
    { icon: FileText, title: t.landing.step4Title, desc: t.landing.step4Desc },
    { icon: Repeat, title: t.landing.step5Title, desc: t.landing.step5Desc },
  ];

  const organizationId = absoluteUrl("/#organization");
  const structuredData = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": organizationId,
        name: SITE_NAME,
        url: absoluteUrl("/"),
        logo: absoluteUrl("/icon.svg"),
        description: t.seo.defaultDescription,
        slogan: t.common.tagline,
      },
      {
        "@type": "WebSite",
        "@id": absoluteUrl("/#website"),
        name: SITE_NAME,
        url: absoluteUrl(lp("/")),
        inLanguage: locale,
        publisher: { "@id": organizationId },
        potentialAction: {
          "@type": "SearchAction",
          target: { "@type": "EntryPoint", urlTemplate: `${absoluteUrl(lp("/marketplace"))}?q={search_term_string}` },
          "query-input": "required name=search_term_string",
        },
      },
    ],
  };

  return (
    <>
      <JsonLd data={structuredData} />
      {/* HERO ------------------------------------------------------------- */}
      <section className="relative overflow-hidden">
        <div className="bg-glow pointer-events-none absolute inset-0" aria-hidden />
        <div className="bg-grid mask-fade-b pointer-events-none absolute inset-x-0 top-0 h-[640px] opacity-70" aria-hidden />

        <div className="relative mx-auto max-w-7xl px-4 pt-14 sm:px-6 sm:pt-20 lg:px-8 lg:pt-24">
          <div className="mx-auto max-w-4xl text-center">
            <Link
              href={lp("/marketplace")}
              className="group inline-flex items-center gap-2 rounded-full border border-border bg-white/80 py-1 pl-1 pr-3 text-xs font-medium text-muted shadow-xs backdrop-blur transition-colors hover:border-primary/30 hover:text-foreground"
            >
              <span className="bg-brand rounded-full px-2 py-0.5 text-[11px] font-semibold text-white">B2B</span>
              {t.landing.eyebrow}
              <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden />
            </Link>
            <h1 className="text-gradient mt-7 text-[40px] font-semibold leading-[1.05] tracking-[-0.035em] text-balance sm:text-6xl lg:text-[76px] lg:leading-[1.02]">
              {t.landing.heroTitle}
            </h1>
            <p className="mx-auto mt-6 max-w-2xl text-base leading-relaxed text-muted sm:text-lg">{t.landing.heroSubtitle}</p>
            <div className="mt-9 flex flex-col justify-center gap-3 sm:flex-row">
              <Button asChild size="lg">
                <Link href={lp("/marketplace")}>
                  {t.landing.heroPrimary} <ArrowRight aria-hidden />
                </Link>
              </Button>
              <Button asChild size="lg" variant="secondary">
                <Link href="/register?role=supplier">{t.landing.heroSecondary}</Link>
              </Button>
            </div>
            <ul className="mt-8 flex flex-wrap justify-center gap-x-6 gap-y-2 text-[13px] text-muted">
              {t.auth.panelPoints.map((p) => (
                <li key={p} className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="size-4 text-primary" aria-hidden /> {p}
                </li>
              ))}
            </ul>
          </div>

          {/* Product preview: bento of textile photography + workflow cards */}
          <div className="relative mx-auto mt-14 max-w-6xl sm:mt-20">
            <div className="absolute inset-x-[10%] -top-8 bottom-6 rounded-full bg-primary/20 blur-3xl" aria-hidden />
            <div className="absolute -left-10 top-1/3 hidden size-40 rounded-full bg-primary-2/25 blur-3xl lg:block" aria-hidden />
            <p className="sr-only">{t.landing.heroPreviewLabel}</p>

            <div className="relative grid gap-2 rounded-[30px] border border-white/80 bg-white/55 p-2 shadow-overlay ring-1 ring-navy/5 backdrop-blur-xl sm:gap-3 sm:p-3 lg:grid-cols-[1.65fr_1fr]">
              {/* Main photo */}
              <figure className="group relative aspect-[4/3] overflow-hidden rounded-[22px] bg-surface-2 sm:aspect-[16/10] lg:aspect-auto lg:min-h-[460px]">
                <Image
                  src={HERO_IMAGE}
                  alt={t.landing.heroImageAlt}
                  fill
                  preload
                  sizes="(min-width: 1280px) 700px, (min-width: 1024px) 60vw, 100vw"
                  className="object-cover transition-transform duration-[1200ms] ease-out group-hover:scale-[1.03]"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-navy/60 via-navy/5 to-transparent" />
                <div className="absolute inset-0 bg-gradient-to-br from-primary/20 via-transparent to-transparent" />

                <PreviewCard
                  className="left-3 top-3 motion-safe:animate-float sm:left-6 sm:top-6"
                  icon={ClipboardList}
                  tone="info"
                  title={t.landing.previewRfq}
                  detail={t.landing.previewRfqDetail}
                />
                <PreviewCard
                  className="bottom-3 right-3 motion-safe:animate-float-slow sm:bottom-6 sm:right-6 lg:hidden"
                  icon={CheckCircle2}
                  tone="success"
                  title={t.landing.previewQuote}
                  detail={t.landing.previewQuoteDetail}
                  progress
                />
                <div className="absolute bottom-6 left-6 hidden items-center gap-2 rounded-full border border-white/25 bg-white/10 py-1.5 pl-1.5 pr-3.5 text-xs font-medium text-white backdrop-blur-md lg:inline-flex" aria-hidden>
                  <span className="bg-brand flex size-6 items-center justify-center rounded-full">
                    <LayoutGrid className="size-3.5" />
                  </span>
                  {t.landing.value1Title}
                </div>
              </figure>

              {/* Side column (desktop) */}
              <div className="hidden gap-3 lg:grid lg:grid-rows-[1fr_auto]">
                <figure className="group relative overflow-hidden rounded-[22px] bg-surface-2">
                  <Image
                    src={HERO_SIDE_IMAGE}
                    alt={t.landing.heroSideImageAlt}
                    fill
                    loading="eager"
                    sizes="400px"
                    className="object-cover transition-transform duration-[1200ms] ease-out group-hover:scale-[1.04]"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-navy/55 via-transparent to-transparent" />
                  <PreviewCard
                    className="inset-x-4 bottom-4 w-auto motion-safe:animate-float-slow sm:w-auto"
                    icon={Handshake}
                    tone="primary"
                    title={t.landing.previewCustomer}
                    detail={t.landing.previewCustomerDetail}
                  />
                </figure>

                <div className="relative overflow-hidden rounded-[22px] border border-border bg-white p-5 shadow-card" aria-hidden>
                  <div className="bg-dots pointer-events-none absolute -right-6 -top-6 size-32 opacity-70 [mask-image:radial-gradient(circle,black,transparent_70%)]" />
                  <div className="relative flex items-center gap-3">
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-success-soft text-success">
                      <CheckCircle2 className="size-5" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-foreground">{t.landing.previewQuote}</p>
                      <p className="truncate text-xs text-muted">{t.landing.previewQuoteDetail}</p>
                    </div>
                  </div>
                  <div className="relative mt-4 flex items-center gap-1.5">
                    {[1, 1, 1, 0, 0].map((on, i) => (
                      <span key={i} className={cn("h-2 flex-1 rounded-full", on ? "bg-brand" : "bg-surface-2")} />
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
        <p className="relative mx-auto mt-10 max-w-7xl px-4 pb-4 text-center text-xs font-medium uppercase tracking-[0.2em] text-subtle sm:px-6 lg:px-8">
          {t.common.tagline}
        </p>
      </section>

      {/* VALUE PROPOSITION (bento) ------------------------------------------ */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8 lg:py-28">
        <SectionHeading eyebrow={t.landing.valueEyebrow} title={t.landing.valueTitle} subtitle={t.landing.valueSubtitle} center />
        <div className="stagger mt-14 grid gap-4 md:grid-cols-3">
          {values.map((v, i) => {
            const wide = i === 0 || i === 3;
            return (
              <div
                key={v.title}
                className={cn(
                  "group relative overflow-hidden rounded-3xl border border-border bg-white p-7 shadow-card transition-all duration-500 ease-spring hover:-translate-y-0.5 hover:border-primary/25 hover:shadow-elevated sm:p-8",
                  wide && "md:col-span-2",
                )}
              >
                {wide && (
                  <>
                    <div className="bg-dots pointer-events-none absolute -right-10 -top-10 size-72 opacity-70 [mask-image:radial-gradient(circle,black,transparent_70%)]" aria-hidden />
                    <v.icon className="pointer-events-none absolute -bottom-6 right-6 hidden size-40 text-primary/[0.07] transition-transform duration-500 group-hover:-rotate-6 group-hover:scale-105 md:block" strokeWidth={1.25} aria-hidden />
                  </>
                )}
                <span className="bg-brand relative flex size-12 items-center justify-center rounded-2xl text-white shadow-glow">
                  <v.icon className="size-5" aria-hidden />
                </span>
                <h3 className="relative mt-6 text-lg font-semibold tracking-tight text-foreground">{v.title}</h3>
                <p className={cn("relative mt-2 text-[15px] leading-relaxed text-muted", wide && "max-w-md")}>{v.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* HOW IT WORKS -------------------------------------------------------- */}
      <section id="how-it-works" className="scroll-mt-20 border-y border-border bg-surface">
        <div className="mx-auto grid max-w-7xl gap-14 px-4 py-20 sm:px-6 lg:grid-cols-[1fr_1.15fr] lg:px-8 lg:py-28">
          <div className="lg:sticky lg:top-28 lg:self-start">
            <SectionHeading eyebrow={t.landing.howEyebrow} title={t.landing.howTitle} />
            <div className="relative mt-10 hidden aspect-[4/3] overflow-hidden rounded-3xl border border-border shadow-elevated lg:block">
              <Image src={FACTORY_IMAGE} alt={t.landing.factoryImageAlt} fill sizes="520px" className="object-cover" />
              <div className="absolute inset-0 bg-gradient-to-t from-navy/40 to-transparent" />
            </div>
          </div>
          <ol className="relative">
            <span className="absolute bottom-8 left-[27px] top-8 w-px bg-gradient-to-b from-primary/40 via-border-strong to-transparent" aria-hidden />
            {steps.map((s, i) => (
              <li key={s.title} className="relative flex gap-5 pb-4 last:pb-0">
                <span className="relative z-10 flex size-14 shrink-0 items-center justify-center rounded-2xl border border-border bg-white text-sm font-semibold text-primary shadow-card">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <div className="min-w-0 flex-1 rounded-2xl border border-border bg-white p-5 shadow-card transition-colors hover:border-primary/25">
                  <h3 className="flex items-center gap-2 text-[15px] font-semibold text-foreground">
                    <s.icon className="size-4 text-primary" aria-hidden />
                    {s.title}
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-muted">{s.desc}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* FEATURED PRODUCTS --------------------------------------------------- */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8 lg:py-28">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <SectionHeading eyebrow={t.landing.featuredProductsEyebrow} title={t.landing.featuredProductsTitle} />
          <Button asChild variant="secondary">
            <Link href={lp("/marketplace")}>
              {t.landing.featuredProductsCta} <ArrowRight aria-hidden />
            </Link>
          </Button>
        </div>
        {!configured ? (
          <BackendNotice t={t} className="mt-10" />
        ) : products.length === 0 ? (
          <div className="mt-10 rounded-3xl border border-dashed border-border-strong">
            <EmptyState icon={Search} title={t.landing.emptyFeatured} />
          </div>
        ) : (
          <>
            <div className="stagger mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {products.map((p) => (
                <ProductCard key={p.id} product={p} t={t} locale={locale} />
              ))}
            </div>
            {products.some((p) => p.is_demo) && <p className="mt-6 text-xs text-subtle">{t.common.sampleNotice}</p>}
          </>
        )}
      </section>

      {/* FEATURED MANUFACTURERS ---------------------------------------------- */}
      {configured && suppliers.length > 0 && (
        <section className="border-t border-border bg-surface">
          <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8 lg:py-28">
            <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
              <SectionHeading eyebrow={t.landing.featuredSuppliersEyebrow} title={t.landing.featuredSuppliersTitle} />
              <Button asChild variant="secondary">
                <Link href={lp("/suppliers")}>
                  {t.landing.featuredSuppliersCta} <ArrowRight aria-hidden />
                </Link>
              </Button>
            </div>
            <div className="stagger mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {suppliers.map((s) => (
                <SupplierCard key={s.id} supplier={s} t={t} locale={locale} />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* BENEFITS ------------------------------------------------------------ */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8 lg:py-28">
        <SectionHeading title={t.landing.benefitsTitle} center />
        <div className="mt-14 grid gap-5 lg:grid-cols-2">
          <BenefitCard
            id="manufacturers"
            icon={Building2}
            title={t.landing.manufacturersTitle}
            subtitle={t.landing.manufacturersSubtitle}
            points={t.landing.manufacturersPoints}
            cta={t.landing.manufacturersCta}
            href="/register?role=supplier"
            dark
          />
          <BenefitCard
            id="buyers"
            icon={Search}
            title={t.landing.buyersTitle}
            subtitle={t.landing.buyersSubtitle}
            points={t.landing.buyersPoints}
            cta={t.landing.buyersCta}
            href="/register?role=buyer"
          />
        </div>
      </section>

      {/* FINAL CTA ----------------------------------------------------------- */}
      <section className="px-4 pb-20 sm:px-6 lg:px-8 lg:pb-28">
        <div className="bg-brand relative mx-auto max-w-7xl overflow-hidden rounded-[32px] px-6 py-16 text-center shadow-glow sm:px-12 sm:py-20">
          <div className="bg-grid pointer-events-none absolute inset-0 opacity-[0.12] invert" aria-hidden />
          <div className="pointer-events-none absolute -left-24 -top-24 size-80 rounded-full bg-white/20 blur-3xl" aria-hidden />
          <div className="pointer-events-none absolute -bottom-32 -right-16 size-96 rounded-full bg-navy/40 blur-3xl" aria-hidden />
          <div className="relative mx-auto max-w-2xl">
            <h2 className="text-3xl font-semibold tracking-[-0.03em] text-white text-balance sm:text-5xl">{t.landing.ctaTitle}</h2>
            <p className="mt-5 text-base leading-relaxed text-white/80 sm:text-lg">{t.landing.ctaSubtitle}</p>
            <div className="mt-9 flex flex-col justify-center gap-3 sm:flex-row">
              <Button asChild size="lg" className="bg-white text-primary shadow-elevated hover:bg-white/90 hover:shadow-overlay">
                <Link href="/register">
                  {t.landing.ctaPrimary} <ArrowRight aria-hidden />
                </Link>
              </Button>
              <Button asChild size="lg" variant="ghost" className="border border-white/30 text-white hover:bg-white/10 hover:text-white">
                <Link href={lp("/marketplace")}>{t.landing.ctaSecondary}</Link>
              </Button>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

function SectionHeading({ eyebrow, title, subtitle, center }: { eyebrow?: string; title: string; subtitle?: string; center?: boolean }) {
  return (
    <div className={cn("max-w-2xl", center && "mx-auto text-center")}>
      {eyebrow && (
        <p className="inline-flex items-center gap-2 rounded-full border border-primary/15 bg-primary-soft px-3 py-1 text-xs font-semibold text-primary">
          <span className="size-1.5 rounded-full bg-primary" aria-hidden />
          {eyebrow}
        </p>
      )}
      <h2 className={cn("text-3xl font-semibold tracking-[-0.03em] text-foreground text-balance sm:text-[42px] sm:leading-[1.1]", eyebrow && "mt-4")}>{title}</h2>
      {subtitle && <p className="mt-4 text-base leading-relaxed text-muted sm:text-lg">{subtitle}</p>}
    </div>
  );
}

function PreviewCard({
  className,
  icon: Icon,
  tone,
  title,
  detail,
  progress,
}: {
  className?: string;
  icon: typeof ClipboardList;
  tone: "info" | "success" | "primary";
  title: string;
  detail: string;
  progress?: boolean;
}) {
  const tones = { info: "bg-info-soft text-info", success: "bg-success-soft text-success", primary: "bg-primary-soft text-primary" } as const;
  return (
    <div className={cn("absolute w-56 rounded-2xl border border-white/60 bg-white/90 p-3.5 shadow-overlay backdrop-blur-md sm:w-64", className)} aria-hidden>
      <div className="flex items-center gap-3">
        <span className={cn("flex size-9 shrink-0 items-center justify-center rounded-xl", tones[tone])}>
          <Icon className="size-[18px]" />
        </span>
        <div className="min-w-0">
          <p className="text-[13px] font-semibold text-foreground">{title}</p>
          <p className="truncate text-xs text-muted">{detail}</p>
        </div>
      </div>
      {progress && (
        <div className="mt-3 flex gap-1">
          {[1, 1, 1, 0, 0].map((on, i) => (
            <span key={i} className={cn("h-1.5 flex-1 rounded-full", on ? "bg-brand" : "bg-surface-2")} />
          ))}
        </div>
      )}
    </div>
  );
}

function BenefitCard({
  id,
  icon: Icon,
  title,
  subtitle,
  points,
  cta,
  href,
  dark,
}: {
  id: string;
  icon: typeof Building2;
  title: string;
  subtitle: string;
  points: string[];
  cta: string;
  href: string;
  dark?: boolean;
}) {
  return (
    <div
      id={id}
      className={cn(
        "relative flex scroll-mt-24 flex-col overflow-hidden rounded-3xl border p-8 sm:p-10",
        dark ? "border-navy bg-navy text-white" : "border-border bg-white shadow-card",
      )}
    >
      {dark && (
        <>
          <div className="pointer-events-none absolute -right-20 -top-20 size-80 rounded-full bg-primary/50 blur-3xl" aria-hidden />
          <div className="bg-grid pointer-events-none absolute inset-0 opacity-[0.06] invert" aria-hidden />
        </>
      )}
      <span className={cn("relative flex size-12 items-center justify-center rounded-2xl", dark ? "bg-white/10 text-white ring-1 ring-white/15" : "bg-brand text-white shadow-glow")}>
        <Icon className="size-5" aria-hidden />
      </span>
      <h3 className="relative mt-7 text-2xl font-semibold tracking-tight">{title}</h3>
      <p className={cn("relative mt-2 text-[15px] leading-relaxed", dark ? "text-white/70" : "text-muted")}>{subtitle}</p>
      <ul className="relative mt-7 space-y-3.5">
        {points.map((p) => (
          <li key={p} className="flex gap-3 text-[15px]">
            <span className={cn("mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full", dark ? "bg-white/15 text-white" : "bg-primary-soft text-primary")}>
              <Check className="size-3" aria-hidden />
            </span>
            <span className={dark ? "text-white/90" : "text-foreground"}>{p}</span>
          </li>
        ))}
      </ul>
      <div className="relative mt-auto pt-9">
        <Button asChild size="lg" variant={dark ? "secondary" : "primary"} className={dark ? "border-transparent" : ""}>
          <Link href={href}>
            {cta} <ArrowRight aria-hidden />
          </Link>
        </Button>
      </div>
    </div>
  );
}
