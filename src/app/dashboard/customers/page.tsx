import { Users } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AddCustomerDialog } from "@/components/dashboard/crm/add-customer-dialog";
import { CustomerFilters } from "@/components/dashboard/crm/customer-filters";
import { SetupCompanyCard } from "@/components/dashboard/widgets";
import { Badge, StatusBadge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Avatar, EmptyState, PageHeader } from "@/components/ui/misc";
import { Table, TableContainer, TD, TH, THead, TR } from "@/components/ui/table";
import { requireRole } from "@/lib/auth";
import { CUSTOMER_STATUSES } from "@/lib/constants";
import { countryName, daysUntil, formatDate, formatMoney, formatRelative, todayISO } from "@/lib/i18n/format";
import { getDictionary, getI18n } from "@/lib/i18n/server";
import { createClient } from "@/lib/supabase/server";
import type { Customer, CustomerStatus } from "@/lib/types";
import { cn, firstParam } from "@/lib/utils";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getDictionary()).crm.title };
}

export default async function CustomersPage({ searchParams }: PageProps<"/dashboard/customers">) {
  const [session, { t, locale }] = await Promise.all([requireRole("supplier", "/dashboard/customers"), getI18n()]);
  if (!session.company) {
    return (
      <>
        <PageHeader title={t.crm.title} description={t.crm.subtitle} />
        <SetupCompanyCard t={t} />
      </>
    );
  }
  const sp = await searchParams;
  const q = firstParam(sp.q)?.trim().slice(0, 100);
  const statusParam = firstParam(sp.status);
  const supabase = await createClient();

  let query = supabase.from("customers").select("*").eq("supplier_company_id", session.company.id).order("last_contact_at", { ascending: false, nullsFirst: false }).limit(300);
  if (statusParam === "follow_up") query = query.lte("next_follow_up", todayISO()).neq("status", "inactive");
  else if (CUSTOMER_STATUSES.includes(statusParam as CustomerStatus)) query = query.eq("status", statusParam as CustomerStatus);
  if (q) {
    const safe = q.replace(/[%,()*\\]/g, " ");
    query = query.or(`name.ilike.%${safe}%,company_name.ilike.%${safe}%,email.ilike.%${safe}%`);
  }
  const [{ data }, { data: orderCounts }, { count: total }] = await Promise.all([
    query,
    supabase.from("orders").select("buyer_id").eq("supplier_company_id", session.company.id),
    supabase.from("customers").select("id", { count: "exact", head: true }).eq("supplier_company_id", session.company.id),
  ]);
  const customers = (data ?? []) as Customer[];
  const ordersByBuyer = new Map<string, number>();
  for (const o of orderCounts ?? []) ordersByBuyer.set(o.buyer_id, (ordersByBuyer.get(o.buyer_id) ?? 0) + 1);

  return (
    <>
      <PageHeader title={t.crm.title} description={t.crm.subtitle} actions={<AddCustomerDialog />} />
      <Suspense>
        <CustomerFilters />
      </Suspense>
      {customers.length === 0 ? (
        <Card>
          <EmptyState icon={Users} title={total ? t.crm.noMatches : t.crm.empty} description={total ? undefined : t.crm.emptyDesc} />
        </Card>
      ) : (
        <Card className="overflow-hidden">
          <TableContainer>
            <Table>
              <THead>
                <TR>
                  <TH>{t.crm.colCustomer}</TH>
                  <TH className="hidden md:table-cell">{t.crm.colCountry}</TH>
                  <TH>{t.crm.colStatus}</TH>
                  <TH className="hidden sm:table-cell">{t.crm.colOrders}</TH>
                  <TH className="hidden lg:table-cell">{t.crm.colValue}</TH>
                  <TH className="hidden lg:table-cell">{t.crm.colLastContact}</TH>
                  <TH>{t.crm.colFollowUp}</TH>
                </TR>
              </THead>
              <tbody>
                {customers.map((c) => {
                  const orders = c.buyer_id ? ordersByBuyer.get(c.buyer_id) ?? 0 : 0;
                  const d = daysUntil(c.next_follow_up);
                  return (
                    <TR key={c.id}>
                      <TD>
                        <Link href={`/dashboard/customers/${c.id}`} className="flex items-center gap-3">
                          <Avatar name={c.company_name ?? c.name} size={34} />
                          <span className="min-w-0">
                            <span className="block max-w-[220px] truncate font-medium text-foreground hover:text-primary">{c.company_name ?? c.name}</span>
                            <span className="block max-w-[220px] truncate text-xs text-muted">{c.company_name ? c.name : c.email ?? t.crm.source[c.source]}</span>
                          </span>
                        </Link>
                      </TD>
                      <TD className="hidden whitespace-nowrap text-muted md:table-cell">{c.country ? countryName(c.country, locale) : "—"}</TD>
                      <TD>
                        <StatusBadge status={c.status} label={t.status.customer[c.status]} />
                      </TD>
                      <TD className="hidden sm:table-cell">
                        <span className="tabular-nums">{orders}</span>
                        {orders > 1 && (
                          <Badge tone="primary" className="ml-2">
                            {t.crm.repeatCustomer}
                          </Badge>
                        )}
                      </TD>
                      <TD className="hidden whitespace-nowrap tabular-nums lg:table-cell">{c.potential_value != null ? formatMoney(c.potential_value, c.currency, locale) : "—"}</TD>
                      <TD className="hidden whitespace-nowrap text-muted lg:table-cell">{c.last_contact_at ? formatRelative(c.last_contact_at, locale) : "—"}</TD>
                      <TD className={cn("whitespace-nowrap", d !== null && d < 0 ? "font-medium text-danger" : d === 0 ? "font-medium text-warning" : "text-muted")}>
                        {c.next_follow_up ? (d !== null && d < 0 ? `${t.crm.overdue} · ${formatDate(c.next_follow_up, locale)}` : d === 0 ? t.crm.today : formatDate(c.next_follow_up, locale)) : "—"}
                      </TD>
                    </TR>
                  );
                })}
              </tbody>
            </Table>
          </TableContainer>
        </Card>
      )}
    </>
  );
}
