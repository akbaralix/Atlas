import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { ProductForm } from "@/components/dashboard/products/product-form";
import { StatusBadge } from "@/components/ui/badge";
import { PageHeader } from "@/components/ui/misc";
import { requireRole } from "@/lib/auth";
import { getCategories } from "@/lib/data/catalog";
import { getDictionary } from "@/lib/i18n/server";
import { createClient } from "@/lib/supabase/server";
import type { Product, ProductImage } from "@/lib/types";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getDictionary()).products.editTitle };
}

export default async function EditProductPage({ params }: PageProps<"/dashboard/products/[productId]/edit">) {
  const { productId } = await params;
  const [session, t, categories] = await Promise.all([requireRole("supplier"), getDictionary(), getCategories()]);
  if (!session.company) redirect("/dashboard/company");
  if (!/^[0-9a-f-]{36}$/i.test(productId)) notFound();
  const supabase = await createClient();
  const { data } = await supabase
    .from("products")
    .select("*, images:product_images(url, storage_path, position)")
    .eq("id", productId)
    .eq("company_id", session.company.id)
    .maybeSingle();
  if (!data) notFound();
  const { images, ...product } = data as Product & { images: Pick<ProductImage, "url" | "storage_path" | "position">[] };
  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader title={t.products.editTitle} description={product.title} actions={<StatusBadge status={product.status} label={t.status.product[product.status]} />} />
      <ProductForm companyId={session.company.id} categories={categories} product={product} images={images} />
    </div>
  );
}
