"use client";

import { KeyRound } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef } from "react";
import { signIn } from "@/actions/auth";
import { errProps, useActionForm } from "@/components/forms/use-action-form";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/input";
import { useI18n } from "@/lib/i18n/provider";
import { GoogleButton, OrDivider } from "./google-button";

const DEMO = [
  { key: "demoSupplier", email: "fergana@demo.atlas.example" },
  { key: "demoBuyer", email: "buyer.hoffmann@demo.atlas.example" },
] as const;

export function LoginForm({ next, showDemo }: { next: string; showDemo: boolean }) {
  const { t } = useI18n();
  const router = useRouter();
  const emailRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);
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
          <Input ref={emailRef} id="email" name="email" type="email" autoComplete="email" required {...errProps(errors, "email")} />
        </Field>
        <Field label={t.auth.password} htmlFor="password" error={errors.password}>
          <Input ref={passwordRef} id="password" name="password" type="password" autoComplete="current-password" required {...errProps(errors, "password")} />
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
      {showDemo && (
        <div className="mt-8 rounded-xl border border-dashed border-border-strong bg-surface/60 p-4">
          <p className="flex items-center gap-2 text-[13px] font-semibold text-foreground">
            <KeyRound className="size-4 text-subtle" aria-hidden /> {t.auth.demoTitle}
          </p>
          <p className="mt-1 text-xs text-muted">{t.auth.demoDesc}</p>
          <div className="mt-3 space-y-2">
            {DEMO.map((d) => (
              <div key={d.email} className="flex items-center justify-between gap-3 rounded-lg border border-border bg-white px-3 py-2">
                <div className="min-w-0">
                  <p className="text-xs font-medium text-foreground">{t.auth[d.key]}</p>
                  <p className="truncate text-xs text-muted">{d.email}</p>
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  onClick={() => {
                    if (emailRef.current) emailRef.current.value = d.email;
                    if (passwordRef.current) passwordRef.current.value = "AtlasDemo2026!";
                  }}
                >
                  {t.auth.useDemo}
                </Button>
              </div>
            ))}
          </div>
        </div>
      )}
    </>
  );
}
