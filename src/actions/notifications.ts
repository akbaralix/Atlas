"use server";

import { revalidatePath } from "next/cache";
import { dbErrorKey, getActor } from "@/lib/action-utils";
import type { ActionResult } from "@/lib/types";

export async function markNotificationsRead(ids?: string[]): Promise<ActionResult> {
  const actor = await getActor();
  if ("error" in actor) return actor.error;
  let query = actor.supabase.from("notifications").update({ read_at: new Date().toISOString() }).eq("user_id", actor.userId).is("read_at", null);
  if (ids?.length) query = query.in("id", ids.filter((id) => /^[0-9a-f-]{36}$/i.test(id)));
  const { error } = await query;
  if (error) return { ok: false, error: dbErrorKey(error) };
  revalidatePath("/dashboard", "layout");
  return { ok: true };
}
