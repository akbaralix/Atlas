import { cache } from "react";
import { isSupabaseConfigured } from "@/lib/env";
import { createPublicClient } from "@/lib/supabase/public";
import { createClient } from "@/lib/supabase/server";
import type { Category, Company, ProductWithRelations } from "@/lib/types";

export const PRODUCT_SELECT =
  "*, company:companies(id, name, country, city, logo_url, is_demo), category:categories(id, slug, name), images:product_images(id, url, position, storage_path)";

export function normalizeProduct(row: ProductWithRelations): ProductWithRelations {
  return {
    ...row,
    price_min: Number(row.price_min),
    price_max: row.price_max === null ? null : Number(row.price_max),
    images: [...(row.images ?? [])].sort((a, b) => a.position - b.position),
  };
}

export const getCategories = cache(async (): Promise<Category[]> => {
  if (!isSupabaseConfigured()) return [];
  const supabase = await createClient();
  const { data } = await supabase.from("categories").select("id, slug, name, sort_order").order("sort_order");
  return (data as Category[]) ?? [];
});

function escapeLike(value: string) {
  return value.replace(/[\\%_]/g, (m) => `\\${m}`);
}

export interface ProductFilters {
  q?: string;
  category?: string;
  country?: string;
  maxMoq?: number;
  minPrice?: number;
  maxPrice?: number;
  currency?: string;
  sort?: "newest" | "price_asc" | "price_desc";
  page?: number;
  pageSize?: number;
  companyId?: string;
  excludeId?: string;
}

export async function searchProducts(filters: ProductFilters): Promise<{ products: ProductWithRelations[]; total: number }> {
  if (!isSupabaseConfigured()) return { products: [], total: 0 };
  const supabase = await createClient();
  const pageSize = filters.pageSize ?? 12;
  const page = Math.max(1, filters.page ?? 1);

  let query = supabase.from("products").select(PRODUCT_SELECT, { count: "exact" }).eq("status", "published");

  if (filters.q) query = query.ilike("title", `%${escapeLike(filters.q.trim())}%`);
  if (filters.category) {
    const categories = await getCategories();
    const cat = categories.find((c) => c.slug === filters.category);
    if (!cat) return { products: [], total: 0 };
    query = query.eq("category_id", cat.id);
  }
  if (filters.country) {
    const { data: companies } = await supabase.from("companies").select("id").eq("kind", "supplier").eq("country", filters.country);
    const ids = (companies ?? []).map((c: { id: string }) => c.id);
    if (ids.length === 0) return { products: [], total: 0 };
    query = query.in("company_id", ids);
  }
  if (filters.companyId) query = query.eq("company_id", filters.companyId);
  if (filters.excludeId) query = query.neq("id", filters.excludeId);
  if (filters.maxMoq) query = query.lte("moq", filters.maxMoq);
  // Prices are only comparable within one currency: no conversion is performed.
  if (filters.minPrice !== undefined || filters.maxPrice !== undefined) {
    query = query.eq("currency", filters.currency ?? "USD");
    if (filters.maxPrice !== undefined) query = query.lte("price_min", filters.maxPrice);
    if (filters.minPrice !== undefined) {
      query = query.or(`price_max.gte.${filters.minPrice},and(price_max.is.null,price_min.gte.${filters.minPrice})`);
    }
  }

  if (filters.sort === "price_asc") query = query.order("price_min", { ascending: true });
  else if (filters.sort === "price_desc") query = query.order("price_min", { ascending: false });
  query = query.order("created_at", { ascending: false });

  const from = (page - 1) * pageSize;
  const { data, count, error } = await query.range(from, from + pageSize - 1);
  if (error) throw new Error(error.message);
  return { products: ((data as ProductWithRelations[]) ?? []).map(normalizeProduct), total: count ?? 0 };
}

/** Cached per request: generateMetadata and the page share one query. */
export const getProduct = cache(async (id: string): Promise<ProductWithRelations | null> => {
  if (!isSupabaseConfigured() || !/^[0-9a-f-]{36}$/i.test(id)) return null;
  const supabase = await createClient();
  const { data } = await supabase.from("products").select(PRODUCT_SELECT).eq("id", id).maybeSingle();
  return data ? normalizeProduct(data as ProductWithRelations) : null;
});

export type SupplierSummary = Company & { product_count: number; cover_image: string | null };

export async function listSuppliers(opts: { q?: string; country?: string; limit?: number } = {}): Promise<SupplierSummary[]> {
  if (!isSupabaseConfigured()) return [];
  const supabase = await createClient();
  let query = supabase
    .from("companies")
    .select("*, products(id, status)")
    .eq("kind", "supplier")
    .order("is_demo", { ascending: true })
    .order("created_at", { ascending: true });
  if (opts.q) query = query.ilike("name", `%${escapeLike(opts.q.trim())}%`);
  if (opts.country) query = query.eq("country", opts.country);
  if (opts.limit) query = query.limit(opts.limit);
  const { data, error } = await query;
  if (error) throw new Error(error.message);
  return ((data ?? []) as (Company & { products: { id: string; status: string }[] })[]).map(({ products, ...c }) => ({
    ...c,
    product_count: (products ?? []).filter((p) => p.status === "published").length,
    cover_image: c.cover_url,
  }));
}

export const getSupplier = cache(async (id: string): Promise<Company | null> => {
  if (!isSupabaseConfigured() || !/^[0-9a-f-]{36}$/i.test(id)) return null;
  const supabase = await createClient();
  const { data } = await supabase.from("companies").select("*").eq("id", id).eq("kind", "supplier").maybeSingle<Company>();
  return data;
});

export async function listSupplierCountries(): Promise<string[]> {
  if (!isSupabaseConfigured()) return [];
  const supabase = await createClient();
  const { data } = await supabase.from("companies").select("country").eq("kind", "supplier");
  return [...new Set((data ?? []).map((r: { country: string }) => r.country))].sort();
}

export interface SitemapData {
  products: { id: string; updatedAt: string; categorySlug: string | null }[];
  suppliers: { id: string; updatedAt: string; country: string }[];
}

/** Public, non-sample catalogue entries for sitemap.xml, read as an anonymous visitor. */
export async function getSitemapData(): Promise<SitemapData> {
  if (!isSupabaseConfigured()) return { products: [], suppliers: [] };
  const supabase = createPublicClient();
  const [productsRes, suppliersRes] = await Promise.all([
    supabase
      .from("products")
      .select("id, updated_at, company_id, category:categories(slug)")
      .eq("status", "published")
      .eq("is_demo", false)
      .order("updated_at", { ascending: false })
      .limit(40000),
    supabase.from("companies").select("id, country, created_at").eq("kind", "supplier").eq("is_demo", false).limit(5000),
  ]);
  const productRows = (productsRes.data ?? []) as unknown as { id: string; updated_at: string; company_id: string; category: { slug: string } | { slug: string }[] | null }[];
  // A supplier page changes when its catalogue does: use its newest product date.
  const latestByCompany = new Map<string, string>();
  for (const p of productRows) {
    const prev = latestByCompany.get(p.company_id);
    if (!prev || p.updated_at > prev) latestByCompany.set(p.company_id, p.updated_at);
  }
  return {
    products: productRows.map((p) => ({
      id: p.id,
      updatedAt: p.updated_at,
      categorySlug: (Array.isArray(p.category) ? p.category[0]?.slug : p.category?.slug) ?? null,
    })),
    suppliers: ((suppliersRes.data ?? []) as { id: string; country: string; created_at: string }[]).map((c) => ({
      id: c.id,
      country: c.country,
      updatedAt: latestByCompany.get(c.id) ?? c.created_at,
    })),
  };
}
