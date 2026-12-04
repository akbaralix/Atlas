"use server";

import { revalidatePath } from "next/cache";
import { dbErrorKey, getActor } from "@/lib/action-utils";
import type { ActionResult, Message } from "@/lib/types";
import { fieldErrors, formToObject, messageSchema } from "@/lib/validation";

const UUID = /^[0-9a-f-]{36}$/i;

/** Buyer -> supplier company, or supplier -> known buyer. Returns the conversation id. */
export async function startConversation(input: {
  supplierCompanyId?: string;
  buyerId?: string;
  productId?: string;
}): Promise<ActionResult<{ conversationId: string }>> {
  const actor = await getActor();
  if ("error" in actor) return actor.error;
  for (const v of [input.supplierCompanyId, input.buyerId, input.productId]) {
    if (v && !UUID.test(v)) return { ok: false, error: "errors.notFound" };
  }
  if (actor.profile.role === "buyer" && !input.supplierCompanyId) return { ok: false, error: "errors.notFound" };
  if (actor.profile.role === "supplier" && !input.buyerId) return { ok: false, error: "errors.buyersOnly" };

  const { data, error } = await actor.supabase.rpc("get_or_create_conversation", {
    p_supplier_company_id: input.supplierCompanyId ?? null,
    p_buyer_id: input.buyerId ?? null,
    p_product_id: input.productId ?? null,
  });
  if (error) return { ok: false, error: dbErrorKey(error) };
  return { ok: true, data: { conversationId: data as string } };
}

export async function sendMessage(formData: FormData): Promise<ActionResult<{ message: Message }>> {
  const actor = await getActor();
  if ("error" in actor) return actor.error;
  const parsed = messageSchema.safeParse(formToObject(formData));
  if (!parsed.success) return { ok: false, error: "validation.checkFields", fieldErrors: fieldErrors(parsed.error) };

  const { data, error } = await actor.supabase
    .from("messages")
    .insert({ conversation_id: parsed.data.conversation_id, sender_id: actor.userId, body: parsed.data.body })
    .select("*")
    .single<Message>();
  if (error) return { ok: false, error: dbErrorKey(error) };
  revalidatePath("/dashboard/messages");
  return { ok: true, data: { message: data } };
}

export async function markConversationRead(conversationId: string): Promise<ActionResult> {
  const actor = await getActor();
  if ("error" in actor) return actor.error;
  if (!UUID.test(conversationId)) return { ok: false, error: "errors.notFound" };
  const { error } = await actor.supabase.rpc("mark_conversation_read", { p_conversation_id: conversationId });
  if (error) return { ok: false, error: dbErrorKey(error) };
  return { ok: true };
}
