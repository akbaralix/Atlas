import { ArrowLeft, Info } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { MessageButton } from "@/components/dashboard/message-button";
import { OrderStatusControl, ReorderButton } from "@/components/dashboard/orders/order-actions";
import { StatusBadge } from "@/components/ui/badge";
import { Card, CardHeader } from "@/components/ui/card";
import { Avatar, DefinitionList, Notice } from "@/components/ui/misc";
import { Table, TableContainer, TD, TH, THead, TR } from "@/components/ui/table";
import { requireUser } from "@/lib/auth";
import { ORDER_TRANSITIONS } from "@/lib/constants";
import { countryName, formatDate, formatDateTime, formatMoney, formatNumber } from "@/lib/i18n/format";
import { getDictionary, getI18n } from "@/lib/i18n/server";
import { createClient } from "@/lib/supabase/server";
import type { Order, OrderEvent, OrderItem, OrderStatus } from "@/lib/types";
import { cn, interpolate } from "@/lib/utils";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getDictionary()).orders.title };
}

type OrderDetail = Order & {
  supplier: { id: string; name: string; country: string; logo_url: string | null } | null;
  buyer_company: { name: string; country: string } | null;
  buyer: { full_name: string | null; email: string | null } | null;
  rfq: { id: string; reference: string } | null;
  original: { id: string; order_number: string } | null;
  items: OrderItem[];
  events: (OrderEvent & { actor: { full_name: string | null } | null })[];
};

export default async function OrderDetailPage({ params }: PageProps<"/dashboard/orders/[orderId]">) {
  const { orderId } = await params;
  const [session, { t, locale }] = await Promise.all([requireUser(`/dashboard/orders/${orderId}`), getI18n()]);
  if (!/^[0-9a-f-]{36}$/i.test(orderId)) notFound();
  const supabase = await createClient();
  const { data } = await supabase
    .from("orders")
    .select(
      "*, supplier:companies!orders_supplier_company_id_fkey(id, name, country, logo_url), buyer_company:companies!orders_buyer_company_id_fkey(name, country), buyer:profiles!orders_buyer_id_fkey(full_name, email), rfq:rfqs(id, reference), original:reorder_of(id, order_number), items:order_items(*), events:order_events(*, actor:profiles(full_name))",
    )
    .eq("id", orderId)
    .maybeSingle();
  if (!data) notFound();
  const order = data as unknown as OrderDetail;
  const role = session.profile.role;
  const isSupplier = role === "supplier";
  const next = (ORDER_TRANSITIONS[role][order.status] ?? []) as OrderStatus[];
  const events = [...order.events].sort((a, b) => a.created_at.localeCompare(b.created_at));

  const eventLabel = (e: OrderEvent) => {
    const s = t.status.order[e.status as OrderStatus] ?? e.status;
    return s;
  };
  const eventNote = (note: string | null) => (note && note in t.orders.eventNotes ? t.orders.eventNotes[note as keyof typeof t.orders.eventNotes] : note);

  return (
    <div className="mx-auto max-w-5xl">
      <Link href="/dashboard/orders" className="mb-4 inline-flex items-center gap-1 text-[13px] text-muted hover:text-foreground">
        <ArrowLeft className="size-3.5" aria-hidden /> {t.orders.title}
      </Link>
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-foreground sm:text-[22px]">{order.order_number}</h1>
          <p className="mt-1 flex flex-wrap gap-x-3 text-sm text-muted">
            <span>
              {t.orders.orderDate}: {formatDate(order.created_at, locale)}
            </span>
            {order.rfq && (
              <Link href={`/dashboard/inquiries/${order.rfq.id}`} className="text-primary hover:underline">
                {interpolate(t.orders.fromRfq, { reference: order.rfq.reference })}
              </Link>
            )}
            {order.original && (
              <Link href={`/dashboard/orders/${order.original.id}`} className="text-primary hover:underline">
                {interpolate(t.orders.reorderOf, { order: order.original.order_number })}
              </Link>
            )}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge status={order.status} label={t.status.order[order.status]} />
          {isSupplier ? (
            <MessageButton buyerId={order.buyer_id} label={t.orders.message} size="sm" />
          ) : (
            <>
              {order.supplier && <MessageButton supplierCompanyId={order.supplier.id} label={t.orders.message} size="sm" />}
              {order.status !== "pending_confirmation" && <ReorderButton orderId={order.id} supplier={order.supplier?.name ?? ""} />}
            </>
          )}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <div className="space-y-6">
          <Card className="overflow-hidden">
            <CardHeader title={t.orders.items} />
            <TableContainer>
              <Table className="min-w-[520px]">
                <THead>
                  <TR>
                    <TH>{t.orders.colProduct}</TH>
                    <TH className="text-right">{t.orders.quantity}</TH>
                    <TH className="text-right">{t.orders.unitPrice}</TH>
                    <TH className="text-right">{t.orders.lineTotal}</TH>
                  </TR>
                </THead>
                <tbody>
                  {order.items.map((i) => (
                    <TR key={i.id}>
                      <TD className="font-medium text-foreground">
                        {i.product_id ? (
                          <Link href={`/marketplace/${i.product_id}`} className="hover:text-primary">
                            {i.product_name}
                          </Link>
                        ) : (
                          i.product_name
                        )}
                      </TD>
                      <TD className="whitespace-nowrap text-right tabular-nums">
                        {formatNumber(i.quantity, locale)} {t.units[i.unit]}
                      </TD>
                      <TD className="whitespace-nowrap text-right tabular-nums">{formatMoney(i.unit_price, order.currency, locale)}</TD>
                      <TD className="whitespace-nowrap text-right font-medium tabular-nums">{formatMoney(i.line_total, order.currency, locale)}</TD>
                    </TR>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="border-t border-border bg-surface/60">
                    <td colSpan={3} className="px-5 py-3 text-right text-sm font-medium text-muted">
                      {t.common.total}
                    </td>
                    <td className="whitespace-nowrap px-5 py-3 text-right text-base font-semibold tabular-nums text-foreground">{formatMoney(order.total_amount, order.currency, locale)}</td>
                  </tr>
                </tfoot>
              </Table>
            </TableContainer>
          </Card>

          <Card>
            <CardHeader title={t.orders.timeline} />
            <ol className="p-5">
              {events.map((e, idx) => (
                <li key={e.id} className="relative flex gap-4 pb-6 last:pb-0">
                  {idx < events.length - 1 && <span className="absolute left-[7px] top-5 h-full w-px bg-border" aria-hidden />}
                  <span className={cn("relative mt-1 size-[15px] shrink-0 rounded-full border-2 bg-white", idx === events.length - 1 ? "border-primary" : "border-border-strong")} aria-hidden />
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-foreground">{eventLabel(e)}</p>
                    <p className="text-xs text-subtle">
                      {formatDateTime(e.created_at, locale)}
                      {e.actor?.full_name ? ` · ${e.actor.full_name}` : ""}
                    </p>
                    {e.note && <p className="mt-1.5 whitespace-pre-line text-[13px] text-muted">{eventNote(e.note)}</p>}
                  </div>
                </li>
              ))}
            </ol>
          </Card>

          <Notice icon={Info}>{t.orders.disclaimer}</Notice>
        </div>

        <aside className="space-y-6">
          <Card>
            <CardHeader title={t.orders.updateStatus} />
            <div className="p-5">
              <OrderStatusControl orderId={order.id} next={next} />
            </div>
          </Card>
          <Card className="p-5">
            <p className="text-xs font-medium uppercase tracking-wide text-subtle">{t.orders.parties}</p>
            <div className="mt-3 space-y-4">
              {order.supplier && (
                <div className="flex items-center gap-3">
                  <Avatar name={order.supplier.name} src={order.supplier.logo_url} size={36} />
                  <div className="min-w-0">
                    <p className="text-xs text-subtle">{t.inquiries.supplierInfo}</p>
                    <p className="truncate text-sm font-semibold text-foreground">{order.supplier.name}</p>
                    <p className="text-xs text-muted">{countryName(order.supplier.country, locale)}</p>
                  </div>
                </div>
              )}
              <div className="flex items-center gap-3">
                <Avatar name={order.buyer_company?.name ?? order.buyer?.full_name} size={36} />
                <div className="min-w-0">
                  <p className="text-xs text-subtle">{t.inquiries.buyerInfo}</p>
                  <p className="truncate text-sm font-semibold text-foreground">{order.buyer_company?.name ?? order.buyer?.full_name ?? "—"}</p>
                  <p className="truncate text-xs text-muted">{[order.buyer?.full_name, order.buyer_company ? countryName(order.buyer_company.country, locale) : null].filter(Boolean).join(" · ")}</p>
                </div>
              </div>
            </div>
            <DefinitionList
              className="mt-4 border-t border-border pt-2"
              items={[
                { label: t.orders.expectedDelivery, value: order.expected_delivery ? formatDate(order.expected_delivery, locale) : "—" },
                { label: t.common.total, value: formatMoney(order.total_amount, order.currency, locale) },
              ]}
            />
          </Card>
        </aside>
      </div>
    </div>
  );
}
