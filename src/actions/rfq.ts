"use server";

import { revalidatePath } from "next/cache";
import { dbErrorKey, getActor } from "@/lib/action-utils";
import type { ActionResult } from "@/lib/types";
import { fieldErrors, formToObject, quotationSchema, rfqSchema } from "@/lib/validation";

/** Buyer submits an RFQ to a supplier (optionally for a specific product). */
export async function createRfq(formData: FormData): Promise<ActionResult<{ id: string }>> {
  const actor = await getActor();
  if ("error" in actor) return actor.error;
  if (actor.profile.role !== "buyer") return { ok: false, error: "errors.buyersOnly" };

  const parsed = rfqSchema.safeParse(formToObject(formData));
  if (!parsed.success) return { ok: false, error: "validation.checkFields", fieldErrors: fieldErrors(parsed.error) };
  const v = parsed.data;

  const { data, error } = await actor.supabase
    .from("rfqs")
    .insert({
      buyer_id: actor.userId,
      supplier_company_id: v.supplier_company_id,
      product_id: v.product_id ?? null,
      product_name: v.product_name,
      description: v.description ?? null,
      quantity: v.quantity,
      unit: v.unit,
      target_price: v.target_price ?? null,
      currency: v.currency,
      destination_country: v.destination_country,
      delivery_date: v.delivery_date ?? null,
      requirements: v.requirements ?? null,
    })
    .select("id")
    .single();
  if (error) return { ok: false, error: dbErrorKey(error) };

  revalidatePath("/dashboard", "layout");
  return { ok: true, data: { id: data.id } };
}

/** Supplier replies to an RFQ addressed to their company. */
export async function sendQuotation(formData: FormData): Promise<ActionResult> {
  const actor = await getActor();
  if ("error" in actor) return actor.error;
  if (actor.profile.role !== "supplier") return { ok: false, error: "errors.suppliersOnly" };
  if (!actor.profile.company_id) return { ok: false, error: "errors.companyRequired" };

  const parsed = quotationSchema.safeParse(formToObject(formData));
  if (!parsed.success) return { ok: false, error: "validation.checkFields", fieldErrors: fieldErrors(parsed.error) };
  const v = parsed.data;

  const { error } = await actor.supabase.from("quotations").insert({
    rfq_id: v.rfq_id,
    supplier_company_id: actor.profile.company_id,
    created_by: actor.userId,
    unit_price: v.unit_price,
    currency: v.currency,
    moq: v.moq ?? null,
    production_time_days: v.production_time_days,
    valid_until: v.valid_until,
    message: v.message ?? null,
  });
  if (error) return { ok: false, error: dbErrorKey(error) };

  revalidatePath("/dashboard", "layout");
  return { ok: true };
}

/** Buyer accepts (creating an order) or rejects a quotation. */
export async function respondToQuotation(quotationId: string, accept: boolean): Promise<ActionResult<{ orderId: string | null; expired?: boolean }>> {
  const actor = await getActor();
  if ("error" in actor) return actor.error;
  if (actor.profile.role !== "buyer") return { ok: false, error: "errors.buyersOnly" };
  if (!/^[0-9a-f-]{36}$/i.test(quotationId)) return { ok: false, error: "errors.notFound" };

  const { data, error } = await actor.supabase.rpc("respond_to_quotation", { p_quotation_id: quotationId, p_accept: accept });
  if (error) return { ok: false, error: dbErrorKey(error) };

  revalidatePath("/dashboard", "layout");
  if (accept && !data) {
    // The function marks the quotation as expired when its validity has passed.
    return { ok: false, error: "errors.quotationExpired" };
  }
  return { ok: true, data: { orderId: (data as string | null) ?? null } };
}
