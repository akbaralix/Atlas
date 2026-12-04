import type { Metadata } from "next";
import { RegisterForm } from "@/components/auth/register-form";
import { BackendNotice } from "@/components/marketplace/backend-notice";
import { isSupabaseConfigured } from "@/lib/env";
import { getDictionary } from "@/lib/i18n/server";
import { firstParam } from "@/lib/utils";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getDictionary();
  return { title: t.auth.createAccount };
}

export default async function RegisterPage({ searchParams }: PageProps<"/register">) {
  const t = await getDictionary();
  const role = firstParam((await searchParams).role) === "buyer" ? "buyer" : "supplier";
  return (
    <>
      {!isSupabaseConfigured() && <BackendNotice t={t} className="mb-6" />}
      <RegisterForm initialRole={role} />
    </>
  );
}
