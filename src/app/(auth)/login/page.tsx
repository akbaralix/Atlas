import type { Metadata } from "next";
import { AlertCircle } from "lucide-react";
import { LoginForm } from "@/components/auth/login-form";
import { BackendNotice } from "@/components/marketplace/backend-notice";
import { Notice } from "@/components/ui/misc";
import { isSupabaseConfigured } from "@/lib/env";
import { getDictionary } from "@/lib/i18n/server";
import { firstParam, safeNext } from "@/lib/utils";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getDictionary();
  return { title: t.auth.signIn };
}

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const t = await getDictionary();
  const sp = await searchParams;
  const next = safeNext(firstParam(sp.next));
  const error = firstParam(sp.error);
  const errorText =
    error === "oauth" ? t.auth.errors.oauthFailed : error === "link" ? t.auth.errors.linkExpired : error === "config" ? t.errors.backendNotConfigured : null;

  return (
    <>
      <h1 className="text-2xl font-semibold tracking-tight text-foreground">{t.auth.loginTitle}</h1>
      <p className="mb-7 mt-1.5 text-sm text-muted">{t.auth.loginSubtitle}</p>
      {!isSupabaseConfigured() && <BackendNotice t={t} className="mb-6" />}
      {errorText && (
        <Notice icon={AlertCircle} tone="danger" className="mb-6">
          {errorText}
        </Notice>
      )}
      <LoginForm next={next} showDemo={isSupabaseConfigured()} />
    </>
  );
}
