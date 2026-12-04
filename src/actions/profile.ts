"use server";

import { revalidatePath } from "next/cache";
import { dbErrorKey, getActor } from "@/lib/action-utils";
import { isLocale } from "@/lib/i18n/config";
import type { ActionResult } from "@/lib/types";
import { fieldErrors, formToObject, profileSchema } from "@/lib/validation";

export async function updateProfile(formData: FormData): Promise<ActionResult> {
  const actor = await getActor();
  if ("error" in actor) return actor.error;
  const parsed = profileSchema.safeParse(formToObject(formData));
  if (!parsed.success) return { ok: false, error: "validation.checkFields", fieldErrors: fieldErrors(parsed.error) };
  const v = parsed.data;
  const { error } = await actor.supabase
    .from("profiles")
    .update({ full_name: v.full_name, job_title: v.job_title ?? null, phone: v.phone ?? null })
    .eq("id", actor.userId);
  if (error) return { ok: false, error: dbErrorKey(error) };
  revalidatePath("/dashboard", "layout");
  return { ok: true };
}

/** Remember the chosen language on the profile too (the cookie is the primary source). */
export async function saveLocalePreference(locale: string): Promise<ActionResult> {
  if (!isLocale(locale)) return { ok: false, error: "validation.invalidChoice" };
  const actor = await getActor();
  if ("error" in actor) return { ok: true };
  await actor.supabase.from("profiles").update({ locale }).eq("id", actor.userId);
  return { ok: true };
}
