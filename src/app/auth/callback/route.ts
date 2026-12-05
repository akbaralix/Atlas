import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { isSupabaseConfigured } from "@/lib/env";
import { requestOrigin } from "@/lib/request-origin";
import { createClient } from "@/lib/supabase/server";
import { safeNext } from "@/lib/utils";

/**
 * Handles OAuth (Google) and email-link callbacks: exchanges the code for a
 * session, makes sure a profile exists, and applies the role chosen at sign-up.
 */
export async function GET(request: NextRequest) {
  const url = new URL(request.url);
  const origin = requestOrigin(request);
  const code = url.searchParams.get("code");
  const tokenHash = url.searchParams.get("token_hash");
  const type = url.searchParams.get("type") as EmailOtpType | null;
  const next = safeNext(url.searchParams.get("next"));
  const role = url.searchParams.get("role");
  const fail = (reason: string) => NextResponse.redirect(new URL(`/login?error=${reason}`, origin));

  if (!isSupabaseConfigured()) return fail("config");
  if (url.searchParams.get("error")) return fail("oauth");

  const supabase = await createClient();
  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (error) return fail("oauth");
  } else if (tokenHash && type) {
    const { error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type });
    if (error) return fail("link");
  } else {
    return fail("link");
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return fail("oauth");

  let { data: profile } = await supabase.from("profiles").select("id, role").eq("id", user.id).maybeSingle();
  if (!profile) {
    const meta = user.user_metadata ?? {};
    await supabase.from("profiles").insert({
      id: user.id,
      email: user.email,
      full_name: meta.full_name ?? meta.name ?? null,
      avatar_url: meta.avatar_url ?? null,
    });
    profile = { id: user.id, role: null };
  }
  if (!profile.role && (role === "buyer" || role === "supplier")) {
    const { error } = await supabase.from("profiles").update({ role }).eq("id", user.id);
    if (!error) profile.role = role;
  }
  if (!profile.role) {
    return NextResponse.redirect(new URL(`/onboarding?next=${encodeURIComponent(next)}`, origin));
  }
  return NextResponse.redirect(new URL(next, origin));
}
