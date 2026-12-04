"use server";

import { revalidatePath } from "next/cache";
import { dbErrorKey, getActor, type Actor } from "@/lib/action-utils";
import type { ActionResult } from "@/lib/types";
import { customerCreateSchema, customerUpdateSchema, fieldErrors, formToObject, noteSchema } from "@/lib/validation";

const UUID = /^[0-9a-f-]{36}$/i;

function supplierOnly(actor: Actor): ActionResult<never> | null {
  if (actor.profile.role !== "supplier") return { ok: false, error: "errors.suppliersOnly" };
  if (!actor.profile.company_id) return { ok: false, error: "errors.companyRequired" };
  return null;
}

export async function createCustomer(formData: FormData): Promise<ActionResult<{ id: string }>> {
  const actor = await getActor();
  if ("error" in actor) return actor.error;
  const denied = supplierOnly(actor);
  if (denied) return denied;
  const parsed = customerCreateSchema.safeParse(formToObject(formData));
  if (!parsed.success) return { ok: false, error: "validation.checkFields", fieldErrors: fieldErrors(parsed.error) };
  const v = parsed.data;
  const { data, error } = await actor.supabase
    .from("customers")
    .insert({
      supplier_company_id: actor.profile.company_id,
      name: v.name,
      company_name: v.company_name ?? null,
      country: v.country ?? null,
      email: v.email ?? null,
      phone: v.phone ?? null,
      status: v.status,
      potential_value: v.potential_value ?? null,
      currency: v.currency,
      source: "manual",
    })
    .select("id")
    .single();
  if (error) return { ok: false, error: dbErrorKey(error) };
  revalidatePath("/dashboard/customers");
  return { ok: true, data: { id: data.id } };
}

export async function updateCustomer(formData: FormData): Promise<ActionResult> {
  const actor = await getActor();
  if ("error" in actor) return actor.error;
  const denied = supplierOnly(actor);
  if (denied) return denied;
  const parsed = customerUpdateSchema.safeParse(formToObject(formData));
  if (!parsed.success) return { ok: false, error: "validation.checkFields", fieldErrors: fieldErrors(parsed.error) };
  const v = parsed.data;
  const { data, error } = await actor.supabase
    .from("customers")
    .update({ status: v.status, next_follow_up: v.next_follow_up ?? null, potential_value: v.potential_value ?? null, currency: v.currency })
    .eq("id", v.id)
    .select("id")
    .maybeSingle();
  if (error) return { ok: false, error: dbErrorKey(error) };
  if (!data) return { ok: false, error: "errors.notFound" };
  revalidatePath("/dashboard/customers");
  revalidatePath(`/dashboard/customers/${v.id}`);
  revalidatePath("/dashboard");
  return { ok: true };
}

export async function addCustomerNote(formData: FormData): Promise<ActionResult> {
  const actor = await getActor();
  if ("error" in actor) return actor.error;
  const denied = supplierOnly(actor);
  if (denied) return denied;
  const parsed = noteSchema.safeParse(formToObject(formData));
  if (!parsed.success) return { ok: false, error: "validation.checkFields", fieldErrors: fieldErrors(parsed.error) };
  const { error } = await actor.supabase.from("customer_notes").insert({ customer_id: parsed.data.customer_id, author_id: actor.userId, body: parsed.data.body });
  if (error) return { ok: false, error: dbErrorKey(error) };
  await actor.supabase.from("customers").update({ last_contact_at: new Date().toISOString() }).eq("id", parsed.data.customer_id);
  revalidatePath(`/dashboard/customers/${parsed.data.customer_id}`);
  return { ok: true };
}

export async function deleteCustomerNote(noteId: string, customerId: string): Promise<ActionResult> {
  const actor = await getActor();
  if ("error" in actor) return actor.error;
  if (!UUID.test(noteId) || !UUID.test(customerId)) return { ok: false, error: "errors.notFound" };
  const { data, error } = await actor.supabase.from("customer_notes").delete().eq("id", noteId).select("id").maybeSingle();
  if (error) return { ok: false, error: dbErrorKey(error) };
  if (!data) return { ok: false, error: "errors.notFound" };
  revalidatePath(`/dashboard/customers/${customerId}`);
  return { ok: true };
}
