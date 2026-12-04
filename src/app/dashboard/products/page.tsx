import { Package, Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { ProductRowActions } from "@/components/dashboard/products/product-row-actions";
import { SetupCompanyCard } from "@/components/dashboard/widgets";
import { ProductImage } from "@/components/marketplace/product-image";
import { SampleBadge, StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState, PageHeader } from "@/components/ui/misc";
import { Table, TableContainer, TD, TH, THead, TR } from "@/components/ui/table";
import { requireRole } from "@/lib/auth";
import { formatDate, formatNumber, formatPriceRange } from "@/lib/i18n/format";
import { getDictionary, getI18n } from "@/lib/i18n/server";
import { createClient } from "@/lib/supabase/server";
import type { Currency, ProductStatus, Unit } from "@/lib/types";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getDictionary()).products.title };
}

type Row = {
  id: string;
  title: string;
  price_min: number;
  price_max: number | null;
  currency: Currency;
  unit: Unit;
  moq: number;
  status: ProductStatus;
  is_demo: boolean;
  updated_at: string;
  category: { slug: string; name: string } | null;
  images: { url: string; position: number }[];
};

export default async function ProductsPage() {
  const [session, { t, locale }] = await Promise.all([requireRole("supplier", "/dashboard/products"), getI18n()]);
  const addButton = (
    <Button asChild>
      <Link href="/dashboard/products/new">
        <Plus /> {t.products.add}
      </Link>
    </Button>
  );
  if (!session.company) {
    return (
      <>
        <PageHeader title={t.products.title} description={t.products.subtitle} />
        <SetupCompanyCard t={t} />
      </>
    );
  }
  const supabase = await createClient();
  const { data } = await supabase
    .from("products")
    .select("id, title, price_min, price_max, currency, unit, moq, status, is_demo, updated_at, category:categories(slug, name), images:product_images(url, position)")
    .eq("company_id", session.company.id)
    .order("updated_at", { ascending: false });
  const rows = (data ?? []) as unknown as Row[];

  return (
    <>
      <PageHeader title={t.products.title} description={t.products.subtitle} actions={addButton} />
      {rows.length === 0 ? (
        <Card>
          <EmptyState icon={Package} title={t.products.empty} description={t.products.emptyDesc} action={addButton} />
        </Card>
      ) : (
        <Card className="overflow-hidden">
        <TableContainer>
          <Table>
            <THead>
              <TR>
                <TH>{t.products.colProduct}</TH>
                <TH className="hidden md:table-cell">{t.products.colCategory}</TH>
                <TH>{t.products.colPrice}</TH>
                <TH className="hidden sm:table-cell">{t.products.colMoq}</TH>
                <TH>{t.products.colStatus}</TH>
                <TH className="hidden lg:table-cell">{t.products.colUpdated}</TH>
                <TH className="w-12">
                  <span className="sr-only">{t.common.actions}</span>
                </TH>
              </TR>
            </THead>
            <tbody>
              {rows.map((p) => (
                <TR key={p.id}>
                  <TD>
                    <Link href={`/dashboard/products/${p.id}/edit`} className="flex items-center gap-3">
                      <span className="relative size-11 shrink-0 overflow-hidden rounded-lg border border-border bg-surface">
                        <ProductImage src={[...p.images].sort((a, b) => a.position - b.position)[0]?.url} alt="" sizes="44px" />
                      </span>
                      <span className="min-w-0">
                        <span className="line-clamp-2 font-medium text-foreground hover:text-primary">{p.title}</span>
                        {p.is_demo && <SampleBadge label={t.common.sample} className="mt-1" />}
                      </span>
                    </Link>
                  </TD>
                  <TD className="hidden text-muted md:table-cell">{p.category ? t.categories[p.category.slug as keyof typeof t.categories] ?? p.category.name : "—"}</TD>
                  <TD className="whitespace-nowrap tabular-nums">
                    {formatPriceRange(p.price_min, p.price_max, p.currency, locale)}
                    <span className="text-muted"> / {t.units[p.unit]}</span>
                  </TD>
                  <TD className="hidden whitespace-nowrap tabular-nums sm:table-cell">
                    {formatNumber(p.moq, locale)} {t.units[p.unit]}
                  </TD>
                  <TD>
                    <StatusBadge status={p.status} label={t.status.product[p.status]} />
                  </TD>
                  <TD className="hidden whitespace-nowrap text-muted lg:table-cell">{formatDate(p.updated_at, locale)}</TD>
                  <TD className="text-right">
                    <ProductRowActions id={p.id} title={p.title} status={p.status} />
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
