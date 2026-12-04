"use client";

import { MailCheck } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { completeOnboarding, requestPasswordReset, updatePassword } from "@/actions/auth";
import { errProps, useActionForm } from "@/components/forms/use-action-form";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/input";
import { useI18n } from "@/lib/i18n/provider";
import { RoleCards } from "./register-form";

export function ForgotPasswordForm() {
  const { t } = useI18n();
  const [sent, setSent] = useState(false);
  const { pending, errors, onSubmit } = useActionForm(requestPasswordReset, { onSuccess: () => setSent(true) });
  if (sent) {
    return (
      <div className="text-center">
        <span className="mx-auto flex size-12 items-center justify-center rounded-xl bg-primary-soft text-primary">
          <MailCheck className="size-6" aria-hidden />
        </span>
        <p className="mt-5 text-sm leading-relaxed text-muted">{t.auth.resetSent}</p>
        <Button asChild variant="secondary" className="mt-6">
          <Link href="/login">{t.auth.backToLogin}</Link>
        </Button>
      </div>
    );
  }
  return (
    <>
      <h1 className="text-2xl font-semibold tracking-tight text-foreground">{t.auth.forgotTitle}</h1>
      <p className="mt-1.5 text-sm text-muted">{t.auth.forgotSubtitle}</p>
      <form onSubmit={onSubmit} noValidate className="mt-7 space-y-4">
        <Field label={t.auth.email} htmlFor="email" error={errors.email}>
          <Input id="email" name="email" type="email" autoComplete="email" required {...errProps(errors, "email")} />
        </Field>
        <Button type="submit" size="lg" className="w-full" loading={pending}>
          {t.auth.sendResetLink}
        </Button>
      </form>
      <p className="mt-6 text-center text-sm">
        <Link href="/login" className="font-medium text-primary hover:underline">
          {t.auth.backToLogin}
        </Link>
      </p>
    </>
  );
}

export function ResetPasswordForm() {
  const { t } = useI18n();
  const router = useRouter();
  const { pending, errors, onSubmit } = useActionForm(updatePassword, {
    successMessage: t.auth.passwordUpdated,
    onSuccess: () => {
      router.replace("/dashboard");
      router.refresh();
    },
  });
  return (
    <>
      <h1 className="text-2xl font-semibold tracking-tight text-foreground">{t.auth.resetTitle}</h1>
      <p className="mt-1.5 text-sm text-muted">{t.auth.resetSubtitle}</p>
      <PasswordFields errors={errors} pending={pending} onSubmit={onSubmit} submitLabel={t.auth.updatePassword} />
    </>
  );
}

export function PasswordFields({
  errors,
  pending,
  onSubmit,
  submitLabel,
  compact,
}: {
  errors: Record<string, string>;
  pending: boolean;
  onSubmit: (e: React.FormEvent<HTMLFormElement>) => void;
  submitLabel: string;
  compact?: boolean;
}) {
  const { t } = useI18n();
  return (
    <form onSubmit={onSubmit} noValidate className={compact ? "grid max-w-xl gap-4 sm:grid-cols-2" : "mt-7 space-y-4"}>
      <Field label={t.auth.newPassword} htmlFor="password" error={errors.password} hint={t.auth.passwordHint}>
        <Input id="password" name="password" type="password" autoComplete="new-password" required minLength={8} {...errProps(errors, "password")} />
      </Field>
      <Field label={t.auth.confirmPassword} htmlFor="confirm" error={errors.confirm}>
        <Input id="confirm" name="confirm" type="password" autoComplete="new-password" required {...errProps(errors, "confirm")} />
      </Field>
      <div className={compact ? "sm:col-span-2" : ""}>
        <Button type="submit" size={compact ? "md" : "lg"} className={compact ? "" : "w-full"} loading={pending}>
          {submitLabel}
        </Button>
      </div>
    </form>
  );
}

export function OnboardingForm({ defaultName }: { defaultName: string }) {
  const { t } = useI18n();
  const router = useRouter();
  const [role, setRole] = useState<"buyer" | "supplier">("buyer");
  const { pending, errors, onSubmit } = useActionForm(completeOnboarding, {
    onSuccess: (data) => {
      router.replace(data?.next ?? "/dashboard");
      router.refresh();
    },
  });
  return (
    <>
      <h1 className="text-2xl font-semibold tracking-tight text-foreground">{t.auth.onboardingTitle}</h1>
      <p className="mt-1.5 text-sm text-muted">{t.auth.onboardingSubtitle}</p>
      <form onSubmit={onSubmit} noValidate className="mt-7 space-y-4">
        <RoleCards role={role} onChange={setRole} />
        <Field label={t.auth.fullName} htmlFor="full_name" error={errors.full_name}>
          <Input id="full_name" name="full_name" defaultValue={defaultName} required maxLength={120} {...errProps(errors, "full_name")} />
        </Field>
        <Button type="submit" size="lg" className="w-full" loading={pending}>
          {t.auth.continue}
        </Button>
      </form>
    </>
  );
}
