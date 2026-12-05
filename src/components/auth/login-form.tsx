"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { signIn } from "@/actions/auth";
import { errProps, useActionForm } from "@/components/forms/use-action-form";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/input";
import { useI18n } from "@/lib/i18n/provider";
import { GoogleButton, OrDivider } from "./google-button";

export function LoginForm({ next }: { next: string }) {
  const { t } = useI18n();
  const router = useRouter();
  const { pending, errors, onSubmit } = useActionForm(signIn, {
    onSuccess: (data) => {
      router.replace(data?.next ?? "/dashboard");
      router.refresh();
    },
  });

  return (
    <>
      <GoogleButton next={next} />
      <OrDivider label={t.common.or} />
      <form onSubmit={onSubmit} noValidate className="space-y-4">
        <input type="hidden" name="next" value={next} />
        <Field label={t.auth.email} htmlFor="email" error={errors.email}>
          <Input id="email" name="email" type="email" autoComplete="email" required {...errProps(errors, "email")} />
        </Field>
        <Field label={t.auth.password} htmlFor="password" error={errors.password}>
          <Input id="password" name="password" type="password" autoComplete="current-password" required {...errProps(errors, "password")} />
        </Field>
        <div className="flex justify-end">
          <Link href="/forgot-password" className="text-[13px] font-medium text-primary hover:underline">
            {t.auth.forgotPassword}
          </Link>
        </div>
        <Button type="submit" size="lg" className="w-full" loading={pending}>
          {pending ? t.auth.signingIn : t.auth.signIn}
        </Button>
      </form>
      <p className="mt-6 text-center text-sm text-muted">
        {t.auth.noAccount}{" "}
        <Link href="/register" className="font-medium text-primary hover:underline">
          {t.auth.createAccount}
        </Link>
      </p>
    </>
  );
}
