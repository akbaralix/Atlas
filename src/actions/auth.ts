"use server";

import { headers } from "next/headers";
import { isSupabaseConfigured, siteUrl } from "@/lib/env";
import { dbErrorKey } from "@/lib/action-utils";
import { createClient } from "@/lib/supabase/server";
import type { ActionResult } from "@/lib/types";
import { safeNext } from "@/lib/utils";
import { fieldErrors, formToObject, loginSchema, passwordSchema, registerSchema } from "@/lib/validation";
import { z } from "zod";

async function origin() {
  const h = await headers();
  return h.get("origin") ?? siteUrl();
}

function authErrorKey(error: { message?: string; code?: string; status?: number }): string {
  const msg = (error.message ?? "").toLowerCase();
  const code = error.code ?? "";
  if (code === "invalid_credentials" || msg.includes("invalid login credentials")) return "auth.errors.invalidCredentials";
  if (code === "email_not_confirmed" || msg.includes("email not confirmed")) return "auth.errors.emailNotConfirmed";
  if (code === "user_already_exists" || msg.includes("already registered")) return "auth.errors.emailTaken";
  if (code === "weak_password" || msg.includes("password should")) return "auth.errors.weakPassword";
  if (error.status === 429 || msg.includes("rate limit")) return "auth.errors.rateLimited";
  if (code === "otp_expired" || msg.includes("expired")) return "auth.errors.linkExpired";
  return "auth.errors.generic";
}

export async function signIn(formData: FormData): Promise<ActionResult<{ next: string }>> {
  if (!isSupabaseConfigured()) return { ok: false, error: "errors.backendNotConfigured" };
  const parsed = loginSchema.safeParse(formToObject(formData));
  if (!parsed.success) return { ok: false, error: "validation.checkFields", fieldErrors: fieldErrors(parsed.error) };
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error) return { ok: false, error: authErrorKey(error) };
  return { ok: true, data: { next: safeNext(String(formData.get("next") ?? "")) } };
}

export async function signUp(formData: FormData): Promise<ActionResult<{ next?: string; checkEmail?: string }>> {
  if (!isSupabaseConfigured()) return { ok: false, error: "errors.backendNotConfigured" };
  const parsed = registerSchema.safeParse(formToObject(formData));
  if (!parsed.success) return { ok: false, error: "validation.checkFields", fieldErrors: fieldErrors(parsed.error) };
  const { email, password, full_name, role } = parsed.data;
  const locale = String(formData.get("locale") ?? "");
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { full_name, role, locale: ["en", "ru", "uz"].includes(locale) ? locale : undefined },
      emailRedirectTo: `${await origin()}/auth/callback?next=/dashboard`,
    },
  });
  if (error) return { ok: false, error: authErrorKey(error) };
  // With email confirmation enabled, an existing address returns a user with no identities.
  if (data.user && (data.user.identities?.length ?? 0) === 0) return { ok: false, error: "auth.errors.emailTaken" };
  if (data.session) return { ok: true, data: { next: role === "supplier" ? "/dashboard/company" : "/dashboard" } };
  return { ok: true, data: { checkEmail: email } };
}

export async function requestPasswordReset(formData: FormData): Promise<ActionResult> {
  if (!isSupabaseConfigured()) return { ok: false, error: "errors.backendNotConfigured" };
  const parsed = z.object({ email: loginSchema.shape.email }).safeParse(formToObject(formData));
  if (!parsed.success) return { ok: false, error: "validation.checkFields", fieldErrors: fieldErrors(parsed.error) };
  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(parsed.data.email, {
    redirectTo: `${await origin()}/auth/callback?next=/reset-password`,
  });
  // Do not reveal whether an account exists; only surface rate limiting.
  if (error && (error.status === 429 || /rate limit/i.test(error.message))) return { ok: false, error: "auth.errors.rateLimited" };
  return { ok: true };
}

export async function updatePassword(formData: FormData): Promise<ActionResult> {
  if (!isSupabaseConfigured()) return { ok: false, error: "errors.backendNotConfigured" };
  const parsed = passwordSchema.safeParse(formToObject(formData));
  if (!parsed.success) return { ok: false, error: "validation.checkFields", fieldErrors: fieldErrors(parsed.error) };
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "auth.errors.linkExpired" };
  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
  if (error) return { ok: false, error: authErrorKey(error) };
  return { ok: true };
}

/** Google OAuth users choose their role once after the first sign-in. */
export async function completeOnboarding(formData: FormData): Promise<ActionResult<{ next: string }>> {
  if (!isSupabaseConfigured()) return { ok: false, error: "errors.backendNotConfigured" };
  const parsed = z
    .object({ role: registerSchema.shape.role, full_name: registerSchema.shape.full_name })
    .safeParse(formToObject(formData));
  if (!parsed.success) return { ok: false, error: "validation.checkFields", fieldErrors: fieldErrors(parsed.error) };
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "errors.notAuthenticated" };

  const { data: profile, error: readError } = await supabase.from("profiles").select("id, role").eq("id", user.id).maybeSingle();
  if (readError) return { ok: false, error: dbErrorKey(readError) };
  if (!profile) {
    const { error } = await supabase
      .from("profiles")
      .insert({ id: user.id, email: user.email, full_name: parsed.data.full_name, role: parsed.data.role });
    if (error) return { ok: false, error: dbErrorKey(error) };
  } else if (!profile.role) {
    const { error } = await supabase.from("profiles").update({ role: parsed.data.role, full_name: parsed.data.full_name }).eq("id", user.id);
    if (error) return { ok: false, error: dbErrorKey(error) };
  }
  return { ok: true, data: { next: parsed.data.role === "supplier" ? "/dashboard/company" : "/dashboard" } };
}
