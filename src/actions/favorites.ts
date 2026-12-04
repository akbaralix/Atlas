"use server";

import { revalidatePath } from "next/cache";
import { dbErrorKey, getActor } from "@/lib/action-utils";
import type { ActionResult } from "@/lib/types";

export async function toggleFavorite(productId: string): Promise<ActionResult<{ saved: boolean }>> {
  const actor = await getActor();
  if ("error" in actor) return actor.error;
  if (actor.profile.role !== "buyer") return { ok: false, error: "errors.buyersOnly" };
  if (!/^[0-9a-f-]{36}$/i.test(productId)) return { ok: false, error: "errors.notFound" };

  const { data: existing } = await actor.supabase
    .from("favorites")
    .select("id")
    .eq("user_id", actor.userId)
    .eq("product_id", productId)
    .maybeSingle();

  if (existing) {
    const { error } = await actor.supabase.from("favorites").delete().eq("id", existing.id);
    if (error) return { ok: false, error: dbErrorKey(error) };
  } else {
    const { error } = await actor.supabase.from("favorites").insert({ user_id: actor.userId, product_id: productId });
    if (error) return { ok: false, error: dbErrorKey(error) };
  }
  revalidatePath("/dashboard/saved");
  revalidatePath("/dashboard");
  return { ok: true, data: { saved: !existing } };
}
