"use server";

import { revalidatePath } from "next/cache";
import { dbErrorKey, getActor } from "@/lib/action-utils";
import { COMPANY_LOGO_BUCKET } from "@/lib/constants";
import { isAllowedImageUrl } from "@/lib/images";
import type { ActionResult } from "@/lib/types";
import { companySchema, fieldErrors, formToObject } from "@/lib/validation";

export async function saveCompany(formData: FormData): Promise<ActionResult<{ id: string; created: boolean }>> {
  const actor = await getActor();
  if ("error" in actor) return actor.error;
  if (!actor.profile.role) return { ok: false, error: "errors.roleRequired" };

  const parsed = companySchema.safeParse(formToObject(formData));
  if (!parsed.success) return { ok: false, error: "validation.checkFields", fieldErrors: fieldErrors(parsed.error) };
  const v = parsed.data;
  const row = {
    name: v.name,
    country: v.country,
    city: v.city ?? null,
    description: v.description ?? null,
    business_type: v.business_type ?? null,
    established_year: v.established_year ?? null,
    production_capacity: v.production_capacity ?? null,
    website: v.website ?? null,
    contact_email: v.contact_email ?? null,
    phone: v.phone ?? null,
  };

  let id: string;
  let created = false;
  if (actor.profile.company_id) {
    const { data, error } = await actor.supabase.from("companies").update(row).eq("id", actor.profile.company_id).select("id").maybeSingle();
    if (error) return { ok: false, error: dbErrorKey(error) };
    if (!data) return { ok: false, error: "errors.forbidden" };
    id = data.id;
  } else {
    const { data, error } = await actor.supabase
      .from("companies")
      .insert({ ...row, owner_id: actor.userId, kind: actor.profile.role })
      .select("id")
      .single();
    if (error) return { ok: false, error: dbErrorKey(error) };
    id = data.id;
    created = true;
  }
  revalidatePath("/dashboard", "layout");
  revalidatePath(`/suppliers/${id}`);
  revalidatePath("/suppliers");
  return { ok: true, data: { id, created } };
}

/** Store (or clear) the logo URL after the browser uploaded the file to Storage. */
export async function setCompanyLogo(input: { url: string | null; path: string | null }): Promise<ActionResult> {
  const actor = await getActor();
  if ("error" in actor) return actor.error;
  const companyId = actor.profile.company_id;
  if (!companyId) return { ok: false, error: "errors.companyRequired" };
  if (input.url && !isAllowedImageUrl(input.url)) return { ok: false, error: "validation.fileType" };
  if (input.path && !input.path.startsWith(`${companyId}/`)) return { ok: false, error: "errors.forbidden" };

  const { data: current } = await actor.supabase.from("companies").select("logo_url").eq("id", companyId).maybeSingle();
  const { error } = await actor.supabase.from("companies").update({ logo_url: input.url }).eq("id", companyId);
  if (error) return { ok: false, error: dbErrorKey(error) };

  // Remove the previous file from our bucket when it was replaced.
  const marker = `/storage/v1/object/public/${COMPANY_LOGO_BUCKET}/`;
  const prev = current?.logo_url as string | null | undefined;
  if (prev && prev !== input.url && prev.includes(marker)) {
    const prevPath = decodeURIComponent(prev.split(marker)[1] ?? "");
    if (prevPath.startsWith(`${companyId}/`)) await actor.supabase.storage.from(COMPANY_LOGO_BUCKET).remove([prevPath]);
  }
  revalidatePath("/dashboard", "layout");
  revalidatePath(`/suppliers/${companyId}`);
  return { ok: true };
}
