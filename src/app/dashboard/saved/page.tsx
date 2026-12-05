import { Bookmark } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { ProductCard } from "@/components/marketplace/product-card";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState, PageHeader } from "@/components/ui/misc";
import { requireRole } from "@/lib/auth";
import { normalizeProduct, PRODUCT_SELECT } from "@/lib/data/catalog";
import { getDictionary, getI18n } from "@/lib/i18n/server";
import { createClient } from "@/lib/supabase/server";
import type { ProductWithRelations } from "@/lib/types";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getDictionary()).dash.nav.saved };
}

export default async function SavedPage() {
  const [session, { t, locale }] = await Promise.all([requireRole("buyer", "/dashboard/saved"), getI18n()]);
  const supabase = await createClient();
  const { data } = await supabase.from("favorites").select(`created_at, product:products(${PRODUCT_SELECT})`).eq("user_id", session.userId).order("created_at", { ascending: false });
  const products = ((data ?? []) as unknown as { product: ProductWithRelations | null }[])
    .map((f) => f.product)
    .filter((p): p is ProductWithRelations => Boolean(p) && p!.status === "published")
    .map(normalizeProduct);

  return (
    <>
      <PageHeader title={t.dash.nav.saved} />
      {products.length === 0 ? (
        <Card>
          <EmptyState
            icon={Bookmark}
            title={t.dash.noSaved}
            description={t.dash.noSavedDesc}
            action={
              <Button asChild>
                <Link href="/marketplace">{t.dash.browseMarketplace}</Link>
              </Button>
            }
          />
        </Card>
      ) : (
        <div className="stagger grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {products.map((p) => (
            <ProductCard key={p.id} product={p} t={t} locale={locale} />
          ))}
        </div>
      )}
    </>
  );
}
