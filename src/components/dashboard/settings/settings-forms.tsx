"use client";

import { LogOut } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef } from "react";
import { updatePassword } from "@/actions/auth";
import { updateProfile } from "@/actions/profile";
import { PasswordFields } from "@/components/auth/password-forms";
import { errProps, useActionForm } from "@/components/forms/use-action-form";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/input";
import { useI18n } from "@/lib/i18n/provider";
import type { Profile } from "@/lib/types";

export function ProfileForm({ profile, email }: { profile: Profile; email: string | null }) {
  const { t } = useI18n();
  const router = useRouter();
  const { pending, errors, onSubmit } = useActionForm(updateProfile, { successMessage: t.settings.profileSaved, onSuccess: () => router.refresh() });
  const opt = { optional: true, optionalLabel: t.common.optional };
  return (
    <form onSubmit={onSubmit} noValidate className="grid max-w-2xl gap-4 sm:grid-cols-2">
      <Field label={t.settings.fullName} htmlFor="full_name" error={errors.full_name}>
        <Input id="full_name" name="full_name" defaultValue={profile.full_name ?? ""} required maxLength={120} {...errProps(errors, "full_name")} />
      </Field>
      <Field label={t.settings.email} htmlFor="email">
        <Input id="email" value={email ?? ""} disabled readOnly />
      </Field>
      <Field label={t.settings.jobTitle} htmlFor="job_title" error={errors.job_title} {...opt}>
        <Input id="job_title" name="job_title" defaultValue={profile.job_title ?? ""} maxLength={120} />
      </Field>
      <Field label={t.settings.phone} htmlFor="phone" error={errors.phone} {...opt}>
        <Input id="phone" name="phone" type="tel" defaultValue={profile.phone ?? ""} maxLength={40} />
      </Field>
      <Field label={t.settings.role} htmlFor="role">
        <Input id="role" value={profile.role === "supplier" ? t.dash.roleSupplier : t.dash.roleBuyer} disabled readOnly />
      </Field>
      <div className="flex items-end">
        <Button type="submit" loading={pending}>
          {t.common.saveChanges}
        </Button>
      </div>
    </form>
  );
}

export function ChangePasswordForm() {
  const { t } = useI18n();
  const ref = useRef<HTMLDivElement>(null);
  const { pending, errors, onSubmit } = useActionForm(updatePassword, {
    successMessage: t.settings.passwordUpdated,
    onSuccess: () => ref.current?.querySelector("form")?.reset(),
  });
  return (
    <div ref={ref}>
      <PasswordFields errors={errors} pending={pending} onSubmit={onSubmit} submitLabel={t.settings.updatePassword} compact />
    </div>
  );
}

export function SignOutButton() {
  const { t } = useI18n();
  return (
    <form action="/auth/signout" method="post">
      <Button type="submit" variant="secondary">
        <LogOut /> {t.nav.signOut}
      </Button>
    </form>
  );
}
