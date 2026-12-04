import { redirect } from "next/navigation";
import { cache } from "react";
import { isSupabaseConfigured } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";
import type { Company, Profile, Role } from "@/lib/types";

export interface SessionContext {
  configured: boolean;
  userId: string | null;
  email: string | null;
  profile: Profile | null;
  company: Company | null;
}

/** Current user, profile and company for this request (memoised per request). */
export const getSession = cache(async (): Promise<SessionContext> => {
  if (!isSupabaseConfigured()) {
    return { configured: false, userId: null, email: null, profile: null, company: null };
  }
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { configured: true, userId: null, email: null, profile: null, company: null };

  const { data: profile } = await supabase.from("profiles").select("*").eq("id", user.id).maybeSingle<Profile>();
  let company: Company | null = null;
  if (profile?.company_id) {
    const { data } = await supabase.from("companies").select("*").eq("id", profile.company_id).maybeSingle<Company>();
    company = data;
  }
  return { configured: true, userId: user.id, email: user.email ?? null, profile: profile ?? null, company };
});

export type AuthedSession = SessionContext & { userId: string; profile: Profile & { role: Role } };

/** For dashboard pages: require a signed-in user with a chosen role. */
export async function requireUser(nextPath = "/dashboard"): Promise<AuthedSession> {
  const session = await getSession();
  if (!session.configured) redirect("/login");
  if (!session.userId) redirect(`/login?next=${encodeURIComponent(nextPath)}`);
  if (!session.profile?.role) redirect("/onboarding");
  return session as AuthedSession;
}

/** Require a specific role; other roles are sent back to their overview. */
export async function requireRole(role: Role, nextPath?: string): Promise<AuthedSession> {
  const session = await requireUser(nextPath);
  if (session.profile.role !== role) redirect("/dashboard");
  return session;
}
