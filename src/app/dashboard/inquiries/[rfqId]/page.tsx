import { ArrowLeft, ArrowRight, Clock, FileText } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { MessageButton } from "@/components/dashboard/message-button";
import { QuotationActions } from "@/components/dashboard/rfq/quotation-actions";
import { QuotationForm } from "@/components/dashboard/rfq/quotation-form";
import { StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { Avatar, DefinitionList, EmptyState, Notice } from "@/components/ui/misc";
import { requireUser } from "@/lib/auth";
import { countryName, daysUntil, formatDate, formatMoney, formatNumber, formatRelative } from "@/lib/i18n/format";
import { getDictionary, getI18n } from "@/lib/i18n/server";
import { createClient } from "@/lib/supabase/server";
import type { Quotation, Rfq } from "@/lib/types";
import { interpolate } from "@/lib/utils";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getDictionary()).inquiries.requestDetails };
}

type RfqDetail = Rfq & {
  supplier: { id: string; name: string; country: string; logo_url: string | null } | null;
  buyer_company: { name: string; country: string } | null;
  buyer: { full_name: string | null; email: string | null } | null;
  product: { id: string; title: string; status: string } | null;
};

export default async function InquiryDetailPage({ params }: PageProps<"/dashboard/inquiries/[rfqId]">) {
  const { rfqId } = await params;
  const [session, { t, locale }] = await Promise.all([requireUser(`/dashboard/inquiries/${rfqId}`), getI18n()]);
  if (!/^[0-9a-f-]{36}$/i.test(rfqId)) notFound();
  const supabase = await createClient();
  const { data } = await supabase
    .from("rfqs")
    .select(
      "*, supplier:companies!rfqs_supplier_company_id_fkey(id, name, country, logo_url), buyer_company:companies!rfqs_buyer_company_id_fkey(name, country), buyer:profiles!rfqs_buyer_id_fkey(full_name, email), product:products(id, title, status)",
    )
    .eq("id", rfqId)
    .maybeSingle();
  if (!data) notFound();
  const rfq = data as unknown as RfqDetail;
  const isSupplier = session.profile.role === "supplier";

  const [{ data: quotes }, { data: order }] = await Promise.all([
    supabase.from("quotations").select("*").eq("rfq_id", rfq.id).order("created_at", { ascending: false }),
    supabase.from("orders").select("id, order_number").eq("rfq_id", rfq.id).maybeSingle(),
  ]);
  const quotations = (quotes ?? []) as Quotation[];
  const open = rfq.status === "pending" || rfq.status === "quoted";
  const hasPending = quotations.some((q) => q.status === "pending");
  const qty = `${formatNumber(rfq.quantity, locale)} ${t.units[rfq.unit]}`;

  const details = [
    { label: t.rfq.quantity, value: qty },
    { label: t.rfq.targetPrice, value: rfq.target_price != null ? formatMoney(rfq.target_price, rfq.currency, locale) : t.inquiries.noTarget },
    { label: t.rfq.destination, value: countryName(rfq.destination_country, locale) },
    { label: t.inquiries.deliveryBy, value: rfq.delivery_date ? formatDate(rfq.delivery_date, locale) : t.common.notProvided },
    { label: t.inquiries.colDate, value: formatDate(rfq.created_at, locale) },
  ];

  return (
    <div className="mx-auto max-w-5xl">
      <Link href="/dashboard/inquiries" className="mb-4 inline-flex items-center gap-1 text-[13px] text-muted hover:text-foreground">
        <ArrowLeft className="size-3.5" aria-hidden /> {isSupplier ? t.inquiries.supplierTitle : t.inquiries.buyerTitle}
      </Link>
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <p className="text-[13px] font-medium text-subtle">{rfq.reference}</p>
          <h1 className="mt-0.5 text-xl font-semibold tracking-tight text-foreground sm:text-[22px]">{rfq.product_name}</h1>
          <p className="mt-1 text-sm text-muted">{interpolate(t.inquiries.submittedOn, { date: formatDate(rfq.created_at, locale) })}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge status={rfq.status} label={t.status.rfq[rfq.status]} />
          {isSupplier ? (
            <MessageButton buyerId={rfq.buyer_id} label={t.inquiries.messageBuyer} size="sm" />
          ) : (
            rfq.supplier && <MessageButton supplierCompanyId={rfq.supplier.id} productId={rfq.product_id ?? undefined} label={t.inquiries.messageSupplier} size="sm" />
          )}
        </div>
      </div>

      {order && (
        <Notice tone="primary" className="mb-6">
          <span className="flex flex-wrap items-center justify-between gap-2">
            <span>{interpolate(t.notifications.types.quotation_accepted, { order_number: order.order_number })}</span>
            <Link href={`/dashboard/orders/${order.id}`} className="inline-flex items-center gap-1 font-semibold hover:underline">
              {t.inquiries.viewOrder} <ArrowRight className="size-3.5" aria-hidden />
            </Link>
          </span>
        </Notice>
      )}

      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <div className="space-y-6">
          <Card>
            <CardHeader title={t.inquiries.requestDetails} />
            <div className="p-5">
              <DefinitionList items={details} />
              {rfq.description && (
                <div className="mt-5">
                  <h3 className="text-[13px] font-semibold text-foreground">{t.rfq.description}</h3>
                  <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-muted">{rfq.description}</p>
                </div>
              )}
              {rfq.requirements && (
                <div className="mt-5">
                  <h3 className="text-[13px] font-semibold text-foreground">{t.rfq.requirements}</h3>
                  <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-muted">{rfq.requirements}</p>
                </div>
              )}
            </div>
          </Card>

          <Card>
            <CardHeader title={t.inquiries.quotations} />
            {quotations.length === 0 ? (
              <EmptyState compact icon={FileText} title={t.inquiries.noQuotations} description={isSupplier ? t.inquiries.supplierNoQuote : t.inquiries.waitingForQuote} />
            ) : (
              <ul className="divide-y divide-border">
                {quotations.map((q) => {
                  const total = formatMoney(Number(q.unit_price) * Number(rfq.quantity), q.currency, locale);
                  const price = formatMoney(q.unit_price, q.currency, locale);
                  const left = daysUntil(q.valid_until);
                  return (
                    <li key={q.id} className="p-5">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <p className="text-lg font-semibold tabular-nums text-foreground">
                            {price} <span className="text-sm font-normal text-muted">/ {t.units[rfq.unit]}</span>
                          </p>
                          <p className="mt-0.5 text-[13px] text-muted">
                            {t.inquiries.estimatedTotal}: <span className="font-medium text-foreground">{total}</span>
                          </p>
                        </div>
                        <StatusBadge status={q.status} label={t.status.quotation[q.status]} />
                      </div>
                      <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-[13px] text-muted">
                        <span className="inline-flex items-center gap-1">
                          <Clock className="size-3.5" aria-hidden /> {interpolate(t.inquiries.productionDays, { count: q.production_time_days })}
                        </span>
                        {q.moq && (
                          <span>
                            {t.inquiries.moq}: {formatNumber(q.moq, locale)} {t.units[rfq.unit]}
                          </span>
                        )}
                        <span className={left !== null && left <= 2 && q.status === "pending" ? "font-medium text-warning" : ""}>
                          {interpolate(t.inquiries.validUntilDate, { date: formatDate(q.valid_until, locale) })}
                        </span>
                        <span>{formatRelative(q.created_at, locale)}</span>
                      </div>
                      {q.message && <p className="mt-3 whitespace-pre-line rounded-lg bg-surface px-4 py-3 text-sm leading-relaxed text-foreground">{q.message}</p>}
                      {!isSupplier && q.status === "pending" && (
                        <div className="mt-4">
                          <QuotationActions quotationId={q.id} supplier={rfq.supplier?.name ?? ""} quantity={qty} price={price} total={total} />
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </Card>

          {isSupplier && open && (
            <Card>
              <CardHeader title={quotations.length ? t.inquiries.sendRevised : t.inquiries.sendQuotation} description={hasPending ? undefined : t.inquiries.supplierNoQuote} />
              <div className="p-5">
                <QuotationForm rfqId={rfq.id} currency={rfq.currency} quantity={rfq.quantity} revised={quotations.length > 0} />
              </div>
            </Card>
          )}
        </div>

        <aside className="space-y-6">
          <Card className="p-5">
            <p className="text-xs font-medium uppercase tracking-wide text-subtle">{isSupplier ? t.inquiries.buyerInfo : t.inquiries.supplierInfo}</p>
            {isSupplier ? (
              <div className="mt-3 flex items-center gap-3">
                <Avatar name={rfq.buyer_company?.name ?? rfq.buyer?.full_name} size={40} />
                <div className="min-w-0">
                  <p className="truncate font-semibold text-foreground">{rfq.buyer_company?.name ?? rfq.buyer?.full_name ?? "—"}</p>
                  <p className="truncate text-[13px] text-muted">{[rfq.buyer?.full_name, rfq.buyer_company ? countryName(rfq.buyer_company.country, locale) : null].filter(Boolean).join(" · ")}</p>
                  {rfq.buyer?.email && (
                    <a href={`mailto:${rfq.buyer.email}`} className="truncate text-[13px] text-primary hover:underline">
                      {rfq.buyer.email}
                    </a>
                  )}
                </div>
              </div>
            ) : (
              rfq.supplier && (
                <Link href={`/suppliers/${rfq.supplier.id}`} className="mt-3 flex items-center gap-3 hover:opacity-90">
                  <Avatar name={rfq.supplier.name} src={rfq.supplier.logo_url} size={40} />
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-foreground">{rfq.supplier.name}</p>
                    <p className="text-[13px] text-muted">{countryName(rfq.supplier.country, locale)}</p>
                  </div>
                </Link>
              )
            )}
          </Card>
          {rfq.product && (rfq.product.status === "published" || isSupplier) && (
            <Button asChild variant="secondary" className="w-full">
              <Link href={`/marketplace/${rfq.product.id}`}>{t.inquiries.viewProduct}</Link>
            </Button>
          )}
        </aside>
      </div>
    </div>
  );
}
