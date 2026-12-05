import { CalendarClock, ClipboardList, FileClock, MessageSquare, Package, ShoppingCart, Users } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/ui/badge";
import { Card, CardHeader } from "@/components/ui/card";
import { Avatar, EmptyState, PageHeader } from "@/components/ui/misc";
import type { AuthedSession } from "@/lib/auth";
import { INTL_LOCALE, type Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import { countryName, daysUntil, formatDate, formatMoney, formatNumber, formatRelative } from "@/lib/i18n/format";
import { createClient } from "@/lib/supabase/server";
import type { Customer, OrderStatus, RfqStatus, Unit } from "@/lib/types";
import { cn, interpolate } from "@/lib/utils";
import { MonthlyBars, SetupCompanyCard, StatCard, ViewAllLink } from "./widgets";

type RfqRow = { id: string; reference: string; product_name: string; product_id: string | null; quantity: number; unit: Unit; status: RfqStatus; created_at: string; buyer_company: { name: string; country: string } | null };
type OrderRow = { id: string; order_number: string; total_amount: number; currency: string; status: OrderStatus; created_at: string; buyer_company: { name: string } | null; items: { product_name: string }[] };

export async function SupplierOverview({ session, t, locale }: { session: AuthedSession; t: Dictionary; locale: Locale }) {
  const name = session.profile.full_name?.split(" ")[0] || "";
  const header = <PageHeader title={interpolate(t.dash.welcome, { name })} description={t.dash.supplierSubtitle} />;
  if (!session.company) {
    return (
      <>
        {header}
        <SetupCompanyCard t={t} />
      </>
    );
  }
  const companyId = session.company.id;
  const supabase = await createClient();
  const sixMonthsAgo = new Date();
  sixMonthsAgo.setUTCMonth(sixMonthsAgo.getUTCMonth() - 5, 1);
  sixMonthsAgo.setUTCHours(0, 0, 0, 0);

  const [products, rfqs, recentRfqs, orders, customers, followUps, activity, allRfqs] = await Promise.all([
    supabase.from("products").select("id, status").eq("company_id", companyId),
    supabase.from("rfqs").select("id, status").eq("supplier_company_id", companyId),
    supabase
      .from("rfqs")
      .select("id, reference, product_name, product_id, quantity, unit, status, created_at, buyer_company:companies!rfqs_buyer_company_id_fkey(name, country)")
      .eq("supplier_company_id", companyId)
      .order("created_at", { ascending: false })
      .limit(5),
    supabase
      .from("orders")
      .select("id, order_number, total_amount, currency, status, created_at, buyer_company:companies!orders_buyer_company_id_fkey(name), items:order_items(product_name)")
      .eq("supplier_company_id", companyId)
      .order("created_at", { ascending: false })
      .limit(5),
    supabase.from("customers").select("id", { count: "exact", head: true }).eq("supplier_company_id", companyId),
    supabase
      .from("customers")
      .select("id, name, company_name, next_follow_up, status")
      .eq("supplier_company_id", companyId)
      .not("next_follow_up", "is", null)
      .order("next_follow_up", { ascending: true })
      .limit(5),
    supabase
      .from("customers")
      .select("id, name, company_name, country, status, last_contact_at")
      .eq("supplier_company_id", companyId)
      .not("last_contact_at", "is", null)
      .order("last_contact_at", { ascending: false })
      .limit(5),
    supabase.from("rfqs").select("product_id, product_name, created_at").eq("supplier_company_id", companyId),
  ]);
  const { count: orderCount } = await supabase.from("orders").select("id", { count: "exact", head: true }).eq("supplier_company_id", companyId);

  const productRows = products.data ?? [];
  const rfqRows = rfqs.data ?? [];
  const activeInquiries = rfqRows.filter((r) => r.status === "pending" || r.status === "quoted").length;
  const awaitingReply = rfqRows.filter((r) => r.status === "pending").length;

  // Top products by number of inquiries.
  const counts = new Map<string, { name: string; count: number; id: string | null }>();
  for (const r of (allRfqs.data ?? []) as { product_id: string | null; product_name: string }[]) {
    const key = r.product_id ?? r.product_name;
    const cur = counts.get(key) ?? { name: r.product_name, count: 0, id: r.product_id };
    cur.count += 1;
    counts.set(key, cur);
  }
  const topProducts = [...counts.values()].sort((a, b) => b.count - a.count).slice(0, 5);

  // Inquiries per month (last 6 months), only shown when data exists.
  const months: { month: string; count: number }[] = [];
  for (let i = 0; i < 6; i++) {
    const d = new Date(sixMonthsAgo);
    d.setUTCMonth(sixMonthsAgo.getUTCMonth() + i);
    months.push({ month: d.toISOString().slice(0, 7), count: 0 });
  }
  for (const r of (allRfqs.data ?? []) as { created_at: string }[]) {
    const m = months.find((x) => x.month === r.created_at.slice(0, 7));
    if (m) m.count += 1;
  }
  const hasChartData = months.some((m) => m.count > 0);

  return (
    <>
      {header}
      <div className="stagger grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <StatCard label={t.dash.stats.totalProducts} value={formatNumber(productRows.length, locale)} hint={interpolate(t.dash.stats.published, { count: productRows.filter((p) => p.status === "published").length })} icon={Package} href="/dashboard/products" />
        <StatCard label={t.dash.stats.activeInquiries} value={formatNumber(activeInquiries, locale)} icon={ClipboardList} href="/dashboard/inquiries" />
        <StatCard label={t.dash.stats.pendingQuotations} value={formatNumber(awaitingReply, locale)} icon={FileClock} href="/dashboard/inquiries?status=pending" />
        <StatCard label={t.dash.stats.totalOrders} value={formatNumber(orderCount ?? 0, locale)} icon={ShoppingCart} href="/dashboard/orders" />
        <StatCard label={t.dash.stats.customers} value={formatNumber(customers.count ?? 0, locale)} icon={Users} href="/dashboard/customers" />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[1.6fr_1fr]">
        <Card>
          <CardHeader title={t.dash.recentInquiries} action={<ViewAllLink href="/dashboard/inquiries" label={t.common.viewAll} />} />
          {(recentRfqs.data ?? []).length === 0 ? (
            <EmptyState compact icon={ClipboardList} title={t.dash.noInquiries} description={t.dash.noInquiriesSupplier} />
          ) : (
            <ul className="divide-y divide-border">
              {((recentRfqs.data ?? []) as unknown as RfqRow[]).map((r) => (
                <li key={r.id}>
                  <Link href={`/dashboard/inquiries/${r.id}`} className="flex items-center gap-4 px-5 py-3.5 transition-colors hover:bg-surface/60">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-foreground">{r.product_name}</p>
                      <p className="mt-0.5 truncate text-xs text-muted">
                        {r.reference} · {r.buyer_company?.name ?? "—"} · {formatNumber(r.quantity, locale)} {t.units[r.unit]}
                      </p>
                    </div>
                    <div className="flex shrink-0 flex-col items-end gap-1">
                      <StatusBadge status={r.status} label={t.status.rfq[r.status]} />
                      <span className="text-xs text-subtle">{formatRelative(r.created_at, locale)}</span>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card>
          <CardHeader title={t.dash.topProducts} description={t.dash.topProductsHint} />
          {topProducts.length === 0 ? (
            productRows.length === 0 ? (
              <EmptyState compact icon={Package} title={t.dash.noProducts} description={t.dash.noProductsDesc} action={<Button asChild size="sm"><Link href="/dashboard/products/new">{t.dash.addProduct}</Link></Button>} />
            ) : (
              <EmptyState compact icon={Package} title={t.dash.noInquiries} />
            )
          ) : (
            <ol className="space-y-3 p-5">
              {topProducts.map((p, i) => (
                <li key={p.name + i} className="flex items-center gap-3">
                  <span className="w-5 text-xs font-semibold tabular-nums text-subtle">{i + 1}</span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline justify-between gap-3">
                      <p className="truncate text-sm font-medium text-foreground">{p.name}</p>
                      <span className="shrink-0 text-xs tabular-nums text-muted">{interpolate(t.dash.inquiriesCount, { count: p.count })}</span>
                    </div>
                    <div className="mt-1.5 h-1.5 rounded-full bg-surface-2">
                      <div className="h-1.5 rounded-full bg-primary" style={{ width: `${(p.count / topProducts[0].count) * 100}%` }} />
                    </div>
                  </div>
                </li>
              ))}
            </ol>
          )}
        </Card>
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[1.6fr_1fr]">
        <Card>
          <CardHeader title={t.dash.recentOrders} action={<ViewAllLink href="/dashboard/orders" label={t.common.viewAll} />} />
          {(orders.data ?? []).length === 0 ? (
            <EmptyState compact icon={ShoppingCart} title={t.dash.noOrders} description={t.dash.noOrdersDesc} />
          ) : (
            <ul className="divide-y divide-border">
              {((orders.data ?? []) as unknown as OrderRow[]).map((o) => (
                <li key={o.id}>
                  <Link href={`/dashboard/orders/${o.id}`} className="flex items-center gap-4 px-5 py-3.5 transition-colors hover:bg-surface/60">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-foreground">
                        {o.order_number} <span className="font-normal text-muted">· {o.buyer_company?.name ?? "—"}</span>
                      </p>
                      <p className="mt-0.5 truncate text-xs text-muted">{o.items.map((i) => i.product_name).join(", ")}</p>
                    </div>
                    <div className="flex shrink-0 flex-col items-end gap-1">
                      <span className="text-sm font-semibold tabular-nums text-foreground">{formatMoney(o.total_amount, o.currency, locale)}</span>
                      <StatusBadge status={o.status} label={t.status.order[o.status]} />
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card>
          <CardHeader title={t.dash.followUps} action={<ViewAllLink href="/dashboard/customers" label={t.common.viewAll} />} />
          {(followUps.data ?? []).length === 0 ? (
            <EmptyState compact icon={CalendarClock} title={t.dash.noFollowUps} />
          ) : (
            <ul className="divide-y divide-border">
              {((followUps.data ?? []) as Pick<Customer, "id" | "name" | "company_name" | "next_follow_up">[]).map((c) => {
                const d = daysUntil(c.next_follow_up);
                return (
                  <li key={c.id}>
                    <Link href={`/dashboard/customers/${c.id}`} className="flex items-center gap-3 px-5 py-3 hover:bg-surface/60">
                      <Avatar name={c.name} size={32} rounded="full" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-foreground">{c.name}</p>
                        <p className="truncate text-xs text-muted">{c.company_name ?? "—"}</p>
                      </div>
                      <span className={cn("shrink-0 text-xs font-medium", d !== null && d < 0 ? "text-danger" : d === 0 ? "text-warning" : "text-muted")}>
                        {d !== null && d < 0 ? t.crm.overdue : d === 0 ? t.crm.today : formatDate(c.next_follow_up, locale, "medium")}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[1.6fr_1fr]">
        {hasChartData ? (
          <Card>
            <CardHeader title={t.dash.inquiriesChart} />
            <div className="p-5">
              <MonthlyBars data={months} locale={INTL_LOCALE[locale]} />
            </div>
          </Card>
        ) : (
          <div className="hidden xl:block" />
        )}
        <Card>
          <CardHeader title={t.dash.customerActivity} />
          {(activity.data ?? []).length === 0 ? (
            <EmptyState compact icon={MessageSquare} title={t.dash.noCustomers} description={t.dash.noCustomersDesc} />
          ) : (
            <ul className="divide-y divide-border">
              {((activity.data ?? []) as Pick<Customer, "id" | "name" | "company_name" | "country" | "status" | "last_contact_at">[]).map((c) => (
                <li key={c.id}>
                  <Link href={`/dashboard/customers/${c.id}`} className="flex items-center gap-3 px-5 py-3 hover:bg-surface/60">
                    <Avatar name={c.company_name ?? c.name} size={32} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-foreground">{c.company_name ?? c.name}</p>
                      <p className="truncate text-xs text-muted">
                        {countryName(c.country, locale)} · {formatRelative(c.last_contact_at, locale)}
                      </p>
                    </div>
                    <StatusBadge status={c.status} label={t.status.customer[c.status]} />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </>
  );
}
