import type { Metadata } from "next";
import { ChangePasswordForm, ProfileForm, SignOutButton } from "@/components/dashboard/settings/settings-forms";
import { LanguageSegmented } from "@/components/layout/language-switcher";
import { Card, CardHeader } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/misc";
import { requireUser } from "@/lib/auth";
import { getDictionary } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getDictionary()).settings.title };
}

export default async function SettingsPage() {
  const [session, t] = await Promise.all([requireUser("/dashboard/settings"), getDictionary()]);
  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <PageHeader title={t.settings.title} description={t.settings.subtitle} className="mb-0" />
      <Card>
        <CardHeader title={t.settings.profile} />
        <div className="p-5">
          <ProfileForm profile={session.profile} email={session.email} />
        </div>
      </Card>
      <Card>
        <CardHeader title={t.settings.language} description={t.settings.languageDesc} />
        <div className="p-5">
          <LanguageSegmented />
        </div>
      </Card>
      <Card>
        <CardHeader title={t.settings.security} description={t.settings.securityDesc} />
        <div className="p-5">
          <ChangePasswordForm />
        </div>
      </Card>
      <Card>
        <CardHeader title={t.settings.session} description={t.settings.sessionDesc} />
        <div className="p-5">
          <SignOutButton />
        </div>
      </Card>
    </div>
  );
}
