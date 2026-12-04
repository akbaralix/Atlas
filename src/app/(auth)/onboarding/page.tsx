import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { OnboardingForm } from "@/components/auth/password-forms";
import { getSession } from "@/lib/auth";
import { getDictionary } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getDictionary();
  return { title: t.auth.onboardingTitle };
}

export default async function OnboardingPage() {
  const session = await getSession();
  if (!session.userId) redirect("/login");
  if (session.profile?.role) redirect("/dashboard");
  return <OnboardingForm defaultName={session.profile?.full_name ?? ""} />;
}
