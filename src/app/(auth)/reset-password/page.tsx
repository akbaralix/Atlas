import type { Metadata } from "next";
import Link from "next/link";
import { ResetPasswordForm } from "@/components/auth/password-forms";
import { Button } from "@/components/ui/button";
import { getSession } from "@/lib/auth";
import { getDictionary } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getDictionary();
  return { title: t.auth.resetTitle };
}

export default async function ResetPasswordPage() {
  const [t, session] = await Promise.all([getDictionary(), getSession()]);
  if (!session.userId) {
    return (
      <div className="text-center">
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">{t.auth.resetTitle}</h1>
        <p className="mt-2 text-sm text-muted">{t.auth.errors.linkExpired}</p>
        <Button asChild variant="secondary" className="mt-6">
          <Link href="/forgot-password">{t.auth.sendResetLink}</Link>
        </Button>
      </div>
    );
  }
  return <ResetPasswordForm />;
}
