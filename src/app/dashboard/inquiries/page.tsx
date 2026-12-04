import { ClipboardList } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { SetupCompanyCard } from "@/components/dashboard/widgets";
import { StatusTabs } from "@/components/dashboard/status-tabs";
import { StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState, PageHeader } from "@/components/ui/misc";
import { Table, TableContainer, TD, TH, THead, TR } from "@/components/ui/table";
import { requireUser } from "@/lib/auth";
import { RFQ_STATUSES } from "@/lib/constants";
import { countryName, formatDate, formatMoney, formatNumber } from "@/lib/i18n/format";
import { getDictionary, getI18n } from "@/lib/i18n/server";
import { createClient } from "@/lib/supabase/server";
import type { Currency, RfqStatus, Unit } from "@/lib/types";
import { firstParam } from "@/lib/utils";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getDictionary()).dash.nav.inquiries };
}

type Row = {
  id: string;
  reference: string;
  product_name: string;
  quantity: number;
  unit: Unit;
  target_price: number | null;
  currency: Currency;
  destination_country: string;
  status: RfqStatus;
  created_at: string;
  supplier: { name: string } | null;
  buyer_company: { name: string } | null;
  buyer: { full_name: string | null } | null;
};

export default async function InquiriesPage({ searchParams }: PageProps<"/dashboard/inquiries">) {
  const [session, { t, locale }] = await Promise.all([requireUser("/dashboard/inquiries"), getI18n()]);
  const isSupplier = session.profile.role === "supplier";
  const title = isSupplier ? t.inquiries.supplierTitle : t.inquiries.buyerTitle;
  const subtitle = isSupplier ? t.inquiries.supplierSubtitle : t.inquiries.buyerSubtitle;
  if (isSupplier && !session.company) {
    return (
      <>
        <PageHeader title={title} description={subtitle} />
        <SetupCompanyCard t={t} />
      </>
    );
  }
  const statusParam = firstParam((await searchParams).status);
  const status = RFQ_STATUSES.includes(statusParam as RfqStatus) ? (statusParam as RfqStatus) : undefined;

  const supabase = await createClient();
  let query = supabase
    .from("rfqs")
    .select(
      "id, reference, product_name, quantity, unit, target_price, currency, destination_country, status, created_at, supplier:companies!rfqs_supplier_company_id_fkey(name), buyer_company:companies!rfqs_buyer_company_id_fkey(name), buyer:profiles!rfqs_buyer_id_fkey(full_name)",
    )
    .order("created_at", { ascending: false })
    .limit(200);
  query = isSupplier ? query.eq("supplier_company_id", session.company!.id) : query.eq("buyer_id", session.userId);
  const [{ data }, { data: all }] = await Promise.all([
    status ? query.eq("status", status) : query,
    isSupplier ? supabase.from("rfqs").select("status").eq("supplier_company_id", session.company!.id) : supabase.from("rfqs").select("status").eq("buyer_id", session.userId),
  ]);
  const rows = (data ?? []) as unknown as Row[];
  const counts = new Map<string, number>();
  for (const r of all ?? []) counts.set(r.status, (counts.get(r.status) ?? 0) + 1);

  return (
    <>
      <PageHeader
        title={title}
        description={subtitle}
        actions={
          !isSupplier && (
            <Button asChild variant="secondary">
              <Link href="/marketplace">{t.dash.browseMarketplace}</Link>
            </Button>
          )
        }
      />
      <StatusTabs
        base="/dashboard/inquiries"
        current={status}
        options={[{ value: "", label: t.inquiries.allStatuses, count: all?.length ?? 0 }, ...RFQ_STATUSES.map((s) => ({ value: s, label: t.status.rfq[s], count: counts.get(s) ?? 0 }))]}
      />
      {rows.length === 0 ? (
        <Card>
          <EmptyState
            icon={ClipboardList}
            title={isSupplier ? t.inquiries.emptySupplier : t.inquiries.emptyBuyer}
            description={isSupplier ? t.inquiries.emptySupplierDesc : t.inquiries.emptyBuyerDesc}
          />
        </Card>
      ) : (
        <Card className="overflow-hidden">
          <TableContainer>
            <Table>
              <THead>
                <TR>
                  <TH>{t.inquiries.colProduct}</TH>
                  <TH>{isSupplier ? t.inquiries.colBuyer : t.inquiries.colSupplier}</TH>
                  <TH>{t.inquiries.colQuantity}</TH>
                  <TH className="hidden lg:table-cell">{t.inquiries.colTarget}</TH>
                  <TH className="hidden md:table-cell">{t.inquiries.colDestination}</TH>
                  <TH>{t.inquiries.colStatus}</TH>
                  <TH className="hidden sm:table-cell">{t.inquiries.colDate}</TH>
                </TR>
              </THead>
              <tbody>
                {rows.map((r) => (
                  <TR key={r.id} className="cursor-pointer">
                    <TD>
                      <Link href={`/dashboard/inquiries/${r.id}`} className="block min-w-0">
                        <span className="block truncate font-medium text-foreground hover:text-primary">{r.product_name}</span>
                        <span className="text-xs text-subtle">{r.reference}</span>
                      </Link>
                    </TD>
                    <TD className="max-w-[200px] truncate text-muted">{isSupplier ? r.buyer_company?.name ?? r.buyer?.full_name ?? "—" : r.supplier?.name ?? "—"}</TD>
                    <TD className="whitespace-nowrap tabular-nums">
                      {formatNumber(r.quantity, locale)} {t.units[r.unit]}
                    </TD>
                    <TD className="hidden whitespace-nowrap tabular-nums lg:table-cell">{r.target_price != null ? formatMoney(r.target_price, r.currency, locale) : <span className="text-subtle">{t.inquiries.noTarget}</span>}</TD>
                    <TD className="hidden whitespace-nowrap text-muted md:table-cell">{countryName(r.destination_country, locale)}</TD>
                    <TD>
                      <StatusBadge status={r.status} label={t.status.rfq[r.status]} />
                    </TD>
                    <TD className="hidden whitespace-nowrap text-muted sm:table-cell">{formatDate(r.created_at, locale)}</TD>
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
