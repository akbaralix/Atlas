import { ShoppingCart } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { SetupCompanyCard } from "@/components/dashboard/widgets";
import { StatusTabs } from "@/components/dashboard/status-tabs";
import { StatusBadge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { EmptyState, PageHeader } from "@/components/ui/misc";
import { Table, TableContainer, TD, TH, THead, TR } from "@/components/ui/table";
import { requireUser } from "@/lib/auth";
import { ORDER_STATUSES } from "@/lib/constants";
import { formatDate, formatMoney } from "@/lib/i18n/format";
import { getDictionary, getI18n } from "@/lib/i18n/server";
import { createClient } from "@/lib/supabase/server";
import type { Currency, OrderStatus } from "@/lib/types";
import { firstParam } from "@/lib/utils";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getDictionary()).orders.title };
}

type Row = {
  id: string;
  order_number: string;
  total_amount: number;
  currency: Currency;
  status: OrderStatus;
  expected_delivery: string | null;
  created_at: string;
  supplier: { name: string } | null;
  buyer_company: { name: string } | null;
  buyer: { full_name: string | null } | null;
  items: { product_name: string }[];
};

export default async function OrdersPage({ searchParams }: PageProps<"/dashboard/orders">) {
  const [session, { t, locale }] = await Promise.all([requireUser("/dashboard/orders"), getI18n()]);
  const isSupplier = session.profile.role === "supplier";
  const subtitle = isSupplier ? t.orders.subtitleSupplier : t.orders.subtitleBuyer;
  if (isSupplier && !session.company) {
    return (
      <>
        <PageHeader title={t.orders.title} description={subtitle} />
        <SetupCompanyCard t={t} />
      </>
    );
  }
  const statusParam = firstParam((await searchParams).status);
  const status = ORDER_STATUSES.includes(statusParam as OrderStatus) ? (statusParam as OrderStatus) : undefined;
  const supabase = await createClient();
  let query = supabase
    .from("orders")
    .select(
      "id, order_number, total_amount, currency, status, expected_delivery, created_at, supplier:companies!orders_supplier_company_id_fkey(name), buyer_company:companies!orders_buyer_company_id_fkey(name), buyer:profiles!orders_buyer_id_fkey(full_name), items:order_items(product_name)",
    )
    .order("created_at", { ascending: false })
    .limit(200);
  query = isSupplier ? query.eq("supplier_company_id", session.company!.id) : query.eq("buyer_id", session.userId);
  if (status) query = query.eq("status", status);
  const { data } = await query;
  const rows = (data ?? []) as unknown as Row[];

  return (
    <>
      <PageHeader title={t.orders.title} description={subtitle} />
      <StatusTabs
        base="/dashboard/orders"
        current={status}
        options={[{ value: "", label: t.orders.allStatuses }, ...ORDER_STATUSES.map((s) => ({ value: s, label: t.status.order[s] }))]}
      />
      {rows.length === 0 ? (
        <Card>
          <EmptyState icon={ShoppingCart} title={t.orders.empty} description={isSupplier ? t.orders.emptyDescSupplier : t.orders.emptyDescBuyer} />
        </Card>
      ) : (
        <Card className="overflow-hidden">
          <TableContainer>
            <Table>
              <THead>
                <TR>
                  <TH>{t.orders.colOrder}</TH>
                  <TH>{isSupplier ? t.orders.colBuyer : t.orders.colSupplier}</TH>
                  <TH className="hidden lg:table-cell">{t.orders.colProduct}</TH>
                  <TH>{t.orders.colTotal}</TH>
                  <TH>{t.orders.colStatus}</TH>
                  <TH className="hidden md:table-cell">{t.orders.colDate}</TH>
                  <TH className="hidden xl:table-cell">{t.orders.colDelivery}</TH>
                </TR>
              </THead>
              <tbody>
                {rows.map((o) => (
                  <TR key={o.id}>
                    <TD>
                      <Link href={`/dashboard/orders/${o.id}`} className="font-medium text-foreground hover:text-primary">
                        {o.order_number}
                      </Link>
                    </TD>
                    <TD className="max-w-[180px] truncate text-muted">{isSupplier ? o.buyer_company?.name ?? o.buyer?.full_name ?? "—" : o.supplier?.name ?? "—"}</TD>
                    <TD className="hidden max-w-[220px] truncate text-muted lg:table-cell">{o.items.map((i) => i.product_name).join(", ")}</TD>
                    <TD className="whitespace-nowrap font-medium tabular-nums">{formatMoney(o.total_amount, o.currency, locale)}</TD>
                    <TD>
                      <StatusBadge status={o.status} label={t.status.order[o.status]} />
                    </TD>
                    <TD className="hidden whitespace-nowrap text-muted md:table-cell">{formatDate(o.created_at, locale)}</TD>
                    <TD className="hidden whitespace-nowrap text-muted xl:table-cell">{o.expected_delivery ? formatDate(o.expected_delivery, locale) : "—"}</TD>
                  </TR>
                ))}
              </tbody>
            </Table>
          </TableContainer>
        </Card>
      )}
    </>
  );
}
