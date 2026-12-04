import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ProductForm } from "@/components/dashboard/products/product-form";
import { PageHeader } from "@/components/ui/misc";
import { requireRole } from "@/lib/auth";
import { getCategories } from "@/lib/data/catalog";
import { getDictionary } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getDictionary()).products.newTitle };
}

export default async function NewProductPage() {
  const [session, t, categories] = await Promise.all([requireRole("supplier", "/dashboard/products/new"), getDictionary(), getCategories()]);
  if (!session.company) redirect("/dashboard/company");
  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader title={t.products.newTitle} description={t.products.newSubtitle} />
      <ProductForm companyId={session.company.id} categories={categories} defaultCountry={session.company.country} />
    </div>
  );
}
