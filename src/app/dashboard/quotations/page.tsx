import { FileText } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { StatusTabs } from "@/components/dashboard/status-tabs";
import { StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState, PageHeader } from "@/components/ui/misc";
import { Table, TableContainer, TD, TH, THead, TR } from "@/components/ui/table";
import { requireRole } from "@/lib/auth";
import { QUOTATION_STATUSES } from "@/lib/constants";
import { formatDate, formatMoney } from "@/lib/i18n/format";
import { getDictionary, getI18n } from "@/lib/i18n/server";
import { createClient } from "@/lib/supabase/server";
import type { Currency, QuotationStatus, Unit } from "@/lib/types";
import { firstParam } from "@/lib/utils";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getDictionary()).quotations.title };
}

type Row = {
  id: string;
  unit_price: number;
  currency: Currency;
  valid_until: string;
  status: QuotationStatus;
  created_at: string;
  supplier: { name: string } | null;
  rfq: { id: string; reference: string; product_name: string; quantity: number; unit: Unit } | null;
};

export default async function QuotationsPage({ searchParams }: PageProps<"/dashboard/quotations">) {
  const [session, { t, locale }] = await Promise.all([requireRole("buyer", "/dashboard/quotations"), getI18n()]);
  const statusParam = firstParam((await searchParams).status);
  const status = QUOTATION_STATUSES.includes(statusParam as QuotationStatus) ? (statusParam as QuotationStatus) : undefined;
  const supabase = await createClient();
  let query = supabase
    .from("quotations")
    .select("id, unit_price, currency, valid_until, status, created_at, supplier:companies!quotations_supplier_company_id_fkey(name), rfq:rfqs!inner(id, reference, product_name, quantity, unit, buyer_id)")
    .eq("rfq.buyer_id", session.userId)
    .order("created_at", { ascending: false })
    .limit(200);
  if (status) query = query.eq("status", status);
  const { data } = await query;
  const rows = (data ?? []) as unknown as Row[];

  return (
    <>
      <PageHeader title={t.quotations.title} description={t.quotations.subtitle} />
      <StatusTabs
        base="/dashboard/quotations"
        current={status}
        options={[{ value: "", label: t.inquiries.allStatuses }, ...QUOTATION_STATUSES.map((s) => ({ value: s, label: t.status.quotation[s] }))]}
      />
      {rows.length === 0 ? (
        <Card>
          <EmptyState icon={FileText} title={t.quotations.empty} description={t.quotations.emptyDesc} />
        </Card>
      ) : (
        <Card className="overflow-hidden">
          <TableContainer>
            <Table>
              <THead>
                <TR>
                  <TH>{t.quotations.colProduct}</TH>
                  <TH>{t.quotations.colSupplier}</TH>
                  <TH>{t.quotations.colUnitPrice}</TH>
                  <TH className="hidden md:table-cell">{t.quotations.colTotal}</TH>
                  <TH className="hidden lg:table-cell">{t.quotations.colValidUntil}</TH>
                  <TH>{t.quotations.colStatus}</TH>
                  <TH className="w-24">
                    <span className="sr-only">{t.common.actions}</span>
                  </TH>
                </TR>
              </THead>
              <tbody>
                {rows.map((q) => (
                  <TR key={q.id}>
                    <TD>
                      <span className="block max-w-[240px] truncate font-medium text-foreground">{q.rfq?.product_name}</span>
                      <span className="text-xs text-subtle">{q.rfq?.reference}</span>
                    </TD>
                    <TD className="max-w-[180px] truncate text-muted">{q.supplier?.name ?? "—"}</TD>
                    <TD className="whitespace-nowrap tabular-nums">
                      {formatMoney(q.unit_price, q.currency, locale)}
                      {q.rfq && <span className="text-muted"> / {t.units[q.rfq.unit]}</span>}
                    </TD>
                    <TD className="hidden whitespace-nowrap tabular-nums md:table-cell">{q.rfq ? formatMoney(Number(q.unit_price) * Number(q.rfq.quantity), q.currency, locale) : "—"}</TD>
                    <TD className="hidden whitespace-nowrap text-muted lg:table-cell">{formatDate(q.valid_until, locale)}</TD>
                    <TD>
                      <StatusBadge status={q.status} label={t.status.quotation[q.status]} />
                    </TD>
                    <TD className="text-right">
                      {q.rfq && (
                        <Button asChild size="sm" variant={q.status === "pending" ? "primary" : "ghost"}>
                          <Link href={`/dashboard/inquiries/${q.rfq.id}`}>{q.status === "pending" ? t.quotations.review : t.common.view}</Link>
                        </Button>
                      )}
                    </TD>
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
