"use server";

import { revalidatePath } from "next/cache";
import { dbErrorKey, getActor } from "@/lib/action-utils";
import { ORDER_STATUSES } from "@/lib/constants";
import type { ActionResult, OrderStatus } from "@/lib/types";

const UUID = /^[0-9a-f-]{36}$/i;

/** Status transitions are authorised in the database (public.update_order_status). */
export async function updateOrderStatus(orderId: string, status: OrderStatus, note?: string): Promise<ActionResult> {
  const actor = await getActor();
  if ("error" in actor) return actor.error;
  if (!UUID.test(orderId) || !ORDER_STATUSES.includes(status)) return { ok: false, error: "errors.invalidTransition" };
  const cleanNote = note?.trim().slice(0, 1000) || null;
  const { error } = await actor.supabase.rpc("update_order_status", { p_order_id: orderId, p_status: status, p_note: cleanNote });
  if (error) return { ok: false, error: dbErrorKey(error) };
  revalidatePath("/dashboard", "layout");
  return { ok: true };
}

export async function reorder(orderId: string): Promise<ActionResult<{ orderId: string }>> {
  const actor = await getActor();
  if ("error" in actor) return actor.error;
  if (actor.profile.role !== "buyer") return { ok: false, error: "errors.buyersOnly" };
  if (!UUID.test(orderId)) return { ok: false, error: "errors.notFound" };
  const { data, error } = await actor.supabase.rpc("reorder", { p_order_id: orderId });
  if (error) return { ok: false, error: dbErrorKey(error) };
  revalidatePath("/dashboard", "layout");
  return { ok: true, data: { orderId: data as string } };
}
