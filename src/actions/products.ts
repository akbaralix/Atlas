"use server";

import { revalidatePath } from "next/cache";
import { dbErrorKey, getActor, type Actor } from "@/lib/action-utils";
import { PRODUCT_IMAGE_BUCKET } from "@/lib/constants";
import { isAllowedImageUrl } from "@/lib/images";
import type { ActionResult } from "@/lib/types";
import { fieldErrors, formToObject, productSchema } from "@/lib/validation";

const UUID = /^[0-9a-f-]{36}$/i;

function requireSupplier(actor: Actor): ActionResult<never> | null {
  if (actor.profile.role !== "supplier") return { ok: false, error: "errors.suppliersOnly" };
  if (!actor.profile.company_id) return { ok: false, error: "errors.companyRequired" };
  return null;
}

function revalidateCatalog(productId?: string) {
  revalidatePath("/dashboard/products");
  revalidatePath("/marketplace");
  revalidatePath("/");
  if (productId) revalidatePath(`/marketplace/${productId}`);
}

/** Create (no id) or update (id) a product, replacing its image list. */
export async function saveProduct(formData: FormData): Promise<ActionResult<{ id: string }>> {
  const actor = await getActor();
  if ("error" in actor) return actor.error;
  const denied = requireSupplier(actor);
  if (denied) return denied;
  const companyId = actor.profile.company_id!;

  const parsed = productSchema.safeParse(formToObject(formData));
  if (!parsed.success) return { ok: false, error: "validation.checkFields", fieldErrors: fieldErrors(parsed.error) };
  const { images, ...v } = parsed.data;

  // Only accept images hosted in our own bucket folder (or the curated demo host).
  for (const img of images) {
    if (!isAllowedImageUrl(img.url)) return { ok: false, error: "validation.fileType", fieldErrors: { images: "validation.fileType" } };
    if (img.storage_path && !img.storage_path.startsWith(`${companyId}/`)) return { ok: false, error: "errors.forbidden" };
  }

  const row = {
    title: v.title,
    description: v.description ?? "",
    category_id: v.category_id,
    price_min: v.price_min,
    price_max: v.price_max ?? null,
    currency: v.currency,
    unit: v.unit,
    moq: v.moq,
    material: v.material ?? null,
    composition: v.composition ?? null,
    colors: v.colors,
    production_capacity: v.production_capacity ?? null,
    country_of_origin: v.country_of_origin ?? null,
    status: v.status,
  };

  const idRaw = String(formData.get("id") ?? "");
  let productId: string;
  let removedPaths: string[] = [];

  if (idRaw) {
    if (!UUID.test(idRaw)) return { ok: false, error: "errors.notFound" };
    const { data: existing } = await actor.supabase.from("product_images").select("storage_path").eq("product_id", idRaw);
    const { data, error } = await actor.supabase.from("products").update(row).eq("id", idRaw).select("id").maybeSingle();
    if (error) return { ok: false, error: dbErrorKey(error) };
    if (!data) return { ok: false, error: "errors.notFound" };
    productId = data.id;
    const keep = new Set(images.map((i) => i.storage_path).filter(Boolean));
    removedPaths = (existing ?? []).map((e) => e.storage_path as string | null).filter((p): p is string => Boolean(p) && !keep.has(p));
    const { error: delErr } = await actor.supabase.from("product_images").delete().eq("product_id", productId);
    if (delErr) return { ok: false, error: dbErrorKey(delErr) };
  } else {
    const { data, error } = await actor.supabase.from("products").insert({ ...row, company_id: companyId }).select("id").single();
    if (error) return { ok: false, error: dbErrorKey(error) };
    productId = data.id;
  }

  if (images.length) {
    const { error } = await actor.supabase
      .from("product_images")
      .insert(images.map((img, position) => ({ product_id: productId, url: img.url, storage_path: img.storage_path ?? null, position })));
    if (error) return { ok: false, error: dbErrorKey(error) };
  }
  if (removedPaths.length) await actor.supabase.storage.from(PRODUCT_IMAGE_BUCKET).remove(removedPaths);

  revalidateCatalog(productId);
  return { ok: true, data: { id: productId } };
}

export async function setProductStatus(productId: string, status: "draft" | "published"): Promise<ActionResult> {
  const actor = await getActor();
  if ("error" in actor) return actor.error;
  const denied = requireSupplier(actor);
  if (denied) return denied;
  if (!UUID.test(productId) || (status !== "draft" && status !== "published")) return { ok: false, error: "errors.notFound" };
  const { data, error } = await actor.supabase.from("products").update({ status }).eq("id", productId).select("id").maybeSingle();
  if (error) return { ok: false, error: dbErrorKey(error) };
  if (!data) return { ok: false, error: "errors.notFound" };
  revalidateCatalog(productId);
  return { ok: true };
}

export async function deleteProduct(productId: string): Promise<ActionResult> {
  const actor = await getActor();
  if ("error" in actor) return actor.error;
  const denied = requireSupplier(actor);
  if (denied) return denied;
  if (!UUID.test(productId)) return { ok: false, error: "errors.notFound" };
  const { data: imgs } = await actor.supabase.from("product_images").select("storage_path").eq("product_id", productId);
  const { data, error } = await actor.supabase.from("products").delete().eq("id", productId).select("id").maybeSingle();
  if (error) return { ok: false, error: dbErrorKey(error) };
  if (!data) return { ok: false, error: "errors.notFound" };
  const paths = (imgs ?? []).map((i) => i.storage_path as string | null).filter((p): p is string => Boolean(p));
  if (paths.length) await actor.supabase.storage.from(PRODUCT_IMAGE_BUCKET).remove(paths);
  revalidateCatalog(productId);
  return { ok: true };
}
