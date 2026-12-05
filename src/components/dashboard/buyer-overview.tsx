import { Bookmark, ClipboardList, Eye, FileText, ShoppingCart, Store } from "lucide-react";
import Link from "next/link";
import { ProductImage } from "@/components/marketplace/product-image";
import { StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { Avatar, EmptyState, PageHeader } from "@/components/ui/misc";
import type { AuthedSession } from "@/lib/auth";
import { ACTIVE_ORDER_STATUSES } from "@/lib/constants";
import type { Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import { countryName, formatMoney, formatNumber, formatPriceRange, formatRelative } from "@/lib/i18n/format";
import { createClient } from "@/lib/supabase/server";
import type { Currency, OrderStatus, RfqStatus, Unit } from "@/lib/types";
import { interpolate } from "@/lib/utils";
import { StatCard, ViewAllLink } from "./widgets";

type RfqRow = { id: string; reference: string; product_name: string; quantity: number; unit: Unit; status: RfqStatus; created_at: string; supplier: { name: string } | null };
type OrderRow = { id: string; order_number: string; total_amount: number; currency: string; status: OrderStatus; supplier: { name: string } | null };
type ViewRow = {
  viewed_at: string;
  product: { id: string; title: string; price_min: number; price_max: number | null; currency: Currency; unit: Unit; status: string; images: { url: string; position: number }[]; company: { name: string } | null } | null;
};

export async function BuyerOverview({ session, t, locale }: { session: AuthedSession; t: Dictionary; locale: Locale }) {
  const supabase = await createClient();
  const uid = session.userId;
  const name = session.profile.full_name?.split(" ")[0] || "";

  const [rfqCount, quoteCount, activeOrders, savedCount, recentRfqs, recentOrders, views, suppliers] = await Promise.all([
    supabase.from("rfqs").select("id", { count: "exact", head: true }).eq("buyer_id", uid),
    supabase.from("quotations").select("id, rfq:rfqs!inner(buyer_id)", { count: "exact", head: true }).eq("rfq.buyer_id", uid).eq("status", "pending"),
    supabase.from("orders").select("id", { count: "exact", head: true }).eq("buyer_id", uid).in("status", ACTIVE_ORDER_STATUSES),
    supabase.from("favorites").select("id", { count: "exact", head: true }).eq("user_id", uid),
    supabase
      .from("rfqs")
      .select("id, reference, product_name, quantity, unit, status, created_at, supplier:companies!rfqs_supplier_company_id_fkey(name)")
      .eq("buyer_id", uid)
      .order("created_at", { ascending: false })
      .limit(5),
    supabase
      .from("orders")
      .select("id, order_number, total_amount, currency, status, supplier:companies!orders_supplier_company_id_fkey(name)")
      .eq("buyer_id", uid)
      .order("created_at", { ascending: false })
      .limit(5),
    supabase
      .from("product_views")
      .select("viewed_at, product:products(id, title, price_min, price_max, currency, unit, status, images:product_images(url, position), company:companies(name))")
      .eq("user_id", uid)
      .order("viewed_at", { ascending: false })
      .limit(8),
    supabase
      .from("conversations")
      .select("supplier_company_id, last_message_at, supplier:companies!conversations_supplier_company_id_fkey(id, name, country, logo_url)")
      .eq("buyer_id", uid)
      .order("last_message_at", { ascending: false, nullsFirst: false })
      .limit(5),
  ]);

  const viewed = ((views.data ?? []) as unknown as ViewRow[]).filter((v) => v.product && v.product.status === "published").slice(0, 4);
  type SupplierRow = { supplier_company_id: string; last_message_at: string | null; supplier: { id: string; name: string; country: string; logo_url: string | null } | null };
  const supplierRows = ((suppliers.data ?? []) as unknown as SupplierRow[]).filter((s) => s.supplier);

  return (
    <>
      <PageHeader
        title={interpolate(t.dash.welcome, { name })}
        description={t.dash.buyerSubtitle}
        actions={
          <Button asChild>
            <Link href="/marketplace">
              <Store /> {t.dash.browseMarketplace}
            </Link>
          </Button>
        }
      />
      <div className="stagger grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label={t.dash.stats.totalInquiries} value={formatNumber(rfqCount.count ?? 0, locale)} icon={ClipboardList} href="/dashboard/inquiries" />
        <StatCard label={t.dash.stats.receivedQuotations} value={formatNumber(quoteCount.count ?? 0, locale)} icon={FileText} href="/dashboard/quotations" />
        <StatCard label={t.dash.stats.activeOrders} value={formatNumber(activeOrders.count ?? 0, locale)} icon={ShoppingCart} href="/dashboard/orders" />
        <StatCard label={t.dash.stats.savedProducts} value={formatNumber(savedCount.count ?? 0, locale)} icon={Bookmark} href="/dashboard/saved" />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-2">
        <Card>
          <CardHeader title={t.dash.recentInquiries} action={<ViewAllLink href="/dashboard/inquiries" label={t.common.viewAll} />} />
          {(recentRfqs.data ?? []).length === 0 ? (
            <EmptyState compact icon={ClipboardList} title={t.dash.noInquiries} description={t.dash.noInquiriesBuyer} action={<Button asChild size="sm"><Link href="/marketplace">{t.dash.browseMarketplace}</Link></Button>} />
          ) : (
            <ul className="divide-y divide-border">
              {((recentRfqs.data ?? []) as unknown as RfqRow[]).map((r) => (
                <li key={r.id}>
                  <Link href={`/dashboard/inquiries/${r.id}`} className="flex items-center gap-4 px-5 py-3.5 hover:bg-surface/60">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-foreground">{r.product_name}</p>
                      <p className="mt-0.5 truncate text-xs text-muted">
                        {r.reference} · {r.supplier?.name ?? "—"} · {formatNumber(r.quantity, locale)} {t.units[r.unit]}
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
          <CardHeader title={t.dash.recentOrders} action={<ViewAllLink href="/dashboard/orders" label={t.common.viewAll} />} />
          {(recentOrders.data ?? []).length === 0 ? (
            <EmptyState compact icon={ShoppingCart} title={t.dash.noOrders} description={t.dash.noOrdersDesc} />
          ) : (
            <ul className="divide-y divide-border">
              {((recentOrders.data ?? []) as unknown as OrderRow[]).map((o) => (
                <li key={o.id}>
                  <Link href={`/dashboard/orders/${o.id}`} className="flex items-center gap-4 px-5 py-3.5 hover:bg-surface/60">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-foreground">{o.order_number}</p>
                      <p className="mt-0.5 truncate text-xs text-muted">{o.supplier?.name ?? "—"}</p>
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
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[1.6fr_1fr]">
        <Card>
          <CardHeader title={t.dash.recentlyViewed} />
          {viewed.length === 0 ? (
            <EmptyState compact icon={Eye} title={t.dash.noViewed} />
          ) : (
            <ul className="grid gap-4 p-5 sm:grid-cols-2">
              {viewed.map(({ product: p }) => (
                <li key={p!.id}>
                  <Link href={`/marketplace/${p!.id}`} className="group flex gap-3 rounded-lg p-1 hover:bg-surface/60">
                    <div className="relative size-16 shrink-0 overflow-hidden rounded-lg border border-border bg-surface">
                      <ProductImage src={[...p!.images].sort((a, b) => a.position - b.position)[0]?.url} alt={p!.title} sizes="64px" />
                    </div>
                    <div className="min-w-0">
                      <p className="line-clamp-2 text-sm font-medium text-foreground group-hover:text-primary">{p!.title}</p>
                      <p className="mt-0.5 truncate text-xs text-muted">{p!.company?.name}</p>
                      <p className="mt-0.5 text-xs font-medium tabular-nums text-foreground">
                        {formatPriceRange(p!.price_min, p!.price_max, p!.currency, locale)} {interpolate(t.common.perUnit, { unit: t.units[p!.unit] })}
                      </p>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>
        <Card>
          <CardHeader title={t.dash.recentSuppliers} />
          {supplierRows.length === 0 ? (
            <EmptyState compact icon={Store} title={t.dash.noSuppliers} />
          ) : (
            <ul className="divide-y divide-border">
              {supplierRows.map((s) => (
                <li key={s.supplier_company_id}>
                  <Link href={`/suppliers/${s.supplier!.id}`} className="flex items-center gap-3 px-5 py-3 hover:bg-surface/60">
                    <Avatar name={s.supplier!.name} src={s.supplier!.logo_url} size={32} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-foreground">{s.supplier!.name}</p>
                      <p className="truncate text-xs text-muted">{countryName(s.supplier!.country, locale)}</p>
                    </div>
                    {s.last_message_at && <span className="shrink-0 text-xs text-subtle">{formatRelative(s.last_message_at, locale)}</span>}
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
