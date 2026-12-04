import { ArrowLeft, ClipboardList, Mail, MapPin, Phone, ShoppingCart, StickyNote } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AddNoteForm, CustomerPipelineForm, DeleteNoteButton } from "@/components/dashboard/crm/customer-forms";
import { MessageButton } from "@/components/dashboard/message-button";
import { Badge, StatusBadge } from "@/components/ui/badge";
import { Card, CardHeader } from "@/components/ui/card";
import { Avatar, EmptyState } from "@/components/ui/misc";
import { requireRole } from "@/lib/auth";
import { countryName, formatDate, formatDateTime, formatMoney, formatRelative } from "@/lib/i18n/format";
import { getDictionary, getI18n } from "@/lib/i18n/server";
import { createClient } from "@/lib/supabase/server";
import type { Currency, Customer, CustomerNote, OrderStatus, RfqStatus } from "@/lib/types";
import { interpolate } from "@/lib/utils";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getDictionary()).crm.title };
}

type HistoryItem =
  | { kind: "rfq"; id: string; date: string; label: string; sub: string; status: RfqStatus }
  | { kind: "order"; id: string; date: string; label: string; sub: string; status: OrderStatus };

export default async function CustomerDetailPage({ params }: PageProps<"/dashboard/customers/[customerId]">) {
  const { customerId } = await params;
  const [session, { t, locale }] = await Promise.all([requireRole("supplier"), getI18n()]);
  if (!session.company || !/^[0-9a-f-]{36}$/i.test(customerId)) notFound();
  const supabase = await createClient();
  const { data } = await supabase.from("customers").select("*").eq("id", customerId).eq("supplier_company_id", session.company.id).maybeSingle();
  if (!data) notFound();
  const c = data as Customer;

  const [{ data: notes }, rfqs, orders] = await Promise.all([
    supabase.from("customer_notes").select("*, author:profiles(full_name)").eq("customer_id", c.id).order("created_at", { ascending: false }),
    c.buyer_id
      ? supabase.from("rfqs").select("id, reference, product_name, status, created_at").eq("supplier_company_id", session.company.id).eq("buyer_id", c.buyer_id)
      : Promise.resolve({ data: [] as { id: string; reference: string; product_name: string; status: RfqStatus; created_at: string }[] }),
    c.buyer_id
      ? supabase.from("orders").select("id, order_number, total_amount, currency, status, created_at").eq("supplier_company_id", session.company.id).eq("buyer_id", c.buyer_id)
      : Promise.resolve({ data: [] as { id: string; order_number: string; total_amount: number; currency: Currency; status: OrderStatus; created_at: string }[] }),
  ]);

  const history: HistoryItem[] = [
    ...(rfqs.data ?? []).map((r) => ({ kind: "rfq" as const, id: r.id, date: r.created_at, label: interpolate(t.crm.inquiry, { reference: r.reference }), sub: r.product_name, status: r.status as RfqStatus })),
    ...(orders.data ?? []).map((o) => ({
      kind: "order" as const,
      id: o.id,
      date: o.created_at,
      label: interpolate(t.crm.order, { order: o.order_number }),
      sub: formatMoney(o.total_amount, o.currency, locale),
      status: o.status as OrderStatus,
    })),
  ].sort((a, b) => b.date.localeCompare(a.date));
  const orderCount = orders.data?.length ?? 0;

  const contact = [
    c.email && { icon: Mail, value: <a href={`mailto:${c.email}`} className="text-primary hover:underline">{c.email}</a> },
    c.phone && { icon: Phone, value: <a href={`tel:${c.phone}`} className="hover:underline">{c.phone}</a> },
    c.country && { icon: MapPin, value: countryName(c.country, locale) },
  ].filter(Boolean) as { icon: typeof Mail; value: React.ReactNode }[];

  return (
    <div className="mx-auto max-w-5xl">
      <Link href="/dashboard/customers" className="mb-4 inline-flex items-center gap-1 text-[13px] text-muted hover:text-foreground">
        <ArrowLeft className="size-3.5" aria-hidden /> {t.crm.title}
      </Link>
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <Avatar name={c.company_name ?? c.name} size={52} />
          <div className="min-w-0">
            <h1 className="text-xl font-semibold tracking-tight text-foreground sm:text-[22px]">{c.company_name ?? c.name}</h1>
            <div className="mt-1 flex flex-wrap items-center gap-2 text-sm text-muted">
              {c.company_name && <span>{c.name}</span>}
              <StatusBadge status={c.status} label={t.status.customer[c.status]} />
              <Badge tone="neutral">{t.crm.source[c.source]}</Badge>
              {orderCount > 1 && <Badge tone="primary">{t.crm.repeatCustomer}</Badge>}
            </div>
          </div>
        </div>
        {c.buyer_id && <MessageButton buyerId={c.buyer_id} label={t.crm.sendMessage} />}
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <div className="space-y-6">
          <Card>
            <CardHeader title={t.crm.notes} />
            <div className="p-5">
              <AddNoteForm customerId={c.id} />
              {(notes ?? []).length === 0 ? (
                <EmptyState compact icon={StickyNote} title={t.crm.noNotes} />
              ) : (
                <ul className="mt-5 space-y-3">
                  {(notes as (CustomerNote & { author: { full_name: string | null } | null })[]).map((n) => (
                    <li key={n.id} className="rounded-lg border border-border bg-surface/50 px-4 py-3">
                      <div className="flex items-start justify-between gap-3">
                        <p className="whitespace-pre-line text-sm leading-relaxed text-foreground">{n.body}</p>
                        {n.author_id === session.userId && <DeleteNoteButton noteId={n.id} customerId={c.id} />}
                      </div>
                      <p className="mt-1.5 text-xs text-subtle">
                        {n.author?.full_name ? `${n.author.full_name} · ` : ""}
                        {formatDateTime(n.created_at, locale)}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </Card>

          <Card>
            <CardHeader title={t.crm.history} />
            {history.length === 0 ? (
              <EmptyState compact icon={ClipboardList} title={t.crm.historyEmpty} />
            ) : (
              <ul className="divide-y divide-border">
                {history.map((h) => (
                  <li key={`${h.kind}-${h.id}`}>
                    <Link href={h.kind === "rfq" ? `/dashboard/inquiries/${h.id}` : `/dashboard/orders/${h.id}`} className="flex items-center gap-3 px-5 py-3 hover:bg-surface/60">
                      <span className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-border bg-surface text-subtle">
                        {h.kind === "rfq" ? <ClipboardList className="size-4" aria-hidden /> : <ShoppingCart className="size-4" aria-hidden />}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-foreground">{h.label}</p>
                        <p className="truncate text-xs text-muted">
                          {h.sub} · {formatDate(h.date, locale)}
                        </p>
                      </div>
                      <StatusBadge status={h.status} label={h.kind === "rfq" ? t.status.rfq[h.status as RfqStatus] : t.status.order[h.status as OrderStatus]} />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>

        <aside className="space-y-6">
          <Card>
            <CardHeader title={t.crm.pipeline} />
            <div className="p-5">
              <CustomerPipelineForm customer={c} />
            </div>
          </Card>
          <Card className="p-5">
            <p className="text-xs font-medium uppercase tracking-wide text-subtle">{t.crm.profile}</p>
            {contact.length === 0 ? (
              <p className="mt-3 text-sm text-muted">{t.common.notProvided}</p>
            ) : (
              <ul className="mt-3 space-y-2.5">
                {contact.map((item, i) => (
                  <li key={i} className="flex items-center gap-2.5 text-sm text-foreground [overflow-wrap:anywhere]">
                    <item.icon className="size-4 shrink-0 text-subtle" aria-hidden /> {item.value}
                  </li>
                ))}
              </ul>
            )}
            <p className="mt-4 border-t border-border pt-3 text-xs text-subtle">
              {t.crm.colLastContact}: {c.last_contact_at ? formatRelative(c.last_contact_at, locale) : "—"}
            </p>
          </Card>
        </aside>
      </div>
    </div>
  );
}
