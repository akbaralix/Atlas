import type { SupabaseClient } from "@supabase/supabase-js";
import { isSupabaseConfigured } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";
import type { ActionResult, Profile } from "@/lib/types";

export type Actor = { supabase: SupabaseClient; userId: string; profile: Profile };

/** Resolve the signed-in user for a server action, or an error result. */
export async function getActor(): Promise<Actor | { error: ActionResult<never> }> {
  if (!isSupabaseConfigured()) return { error: { ok: false, error: "errors.backendNotConfigured" } };
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: { ok: false, error: "errors.notAuthenticated" } };
  const { data: profile, error } = await supabase.from("profiles").select("*").eq("id", user.id).maybeSingle<Profile>();
  if (isSchemaMissing(error)) return { error: { ok: false, error: "errors.schemaMissing" } };
  if (!profile) return { error: { ok: false, error: "errors.notAuthenticated" } };
  return { supabase, userId: user.id, profile };
}

const DB_ERRORS: Record<string, string> = {
  not_authorized: "errors.forbidden",
  not_authenticated: "errors.notAuthenticated",
  rfq_closed: "errors.rfqClosed",
  rfq_not_found: "errors.notFound",
  quotation_not_found: "errors.notFound",
  order_not_found: "errors.notFound",
  quotation_not_pending: "errors.quotationNotPending",
  invalid_status_transition: "errors.invalidTransition",
  valid_until_in_past: "validation.futureDate",
  role_locked: "errors.roleLocked",
  role_required: "errors.roleRequired",
  company_kind_mismatch: "errors.forbidden",
  invalid_supplier: "errors.notFound",
  product_supplier_mismatch: "errors.notFound",
  rfq_not_addressed_to_company: "errors.forbidden",
};

/** True when the database schema (migrations) has not been applied. */
export function isSchemaMissing(error: { code?: string } | null | undefined): boolean {
  return Boolean(error?.code && ["PGRST205", "PGRST202", "42P01", "42883"].includes(error.code));
}

/** Map a PostgREST / Postgres error to an i18n key. Never leaks raw SQL errors to users. */
export function dbErrorKey(error: { message?: string; code?: string } | null | undefined): string {
  if (!error) return "errors.generic";
  const msg = error.message ?? "";
  for (const [needle, key] of Object.entries(DB_ERRORS)) {
    if (msg.includes(needle)) return key;
  }
  if (isSchemaMissing(error)) return "errors.schemaMissing";
  if (error.code === "42501" || /row-level security/i.test(msg)) return "errors.forbidden";
  if (error.code === "23505") return "errors.generic";
  console.error("[atlas] database error:", error);
  return "errors.generic";
}
