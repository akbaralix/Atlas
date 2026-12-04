"use client";

import { Building2, MailCheck, ShoppingBag } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { signUp } from "@/actions/auth";
import { errProps, useActionForm } from "@/components/forms/use-action-form";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/input";
import { useI18n } from "@/lib/i18n/provider";
import { cn, interpolate } from "@/lib/utils";
import { GoogleButton, OrDivider } from "./google-button";

export function RoleCards({ role, onChange, name = "role" }: { role: "buyer" | "supplier"; onChange: (r: "buyer" | "supplier") => void; name?: string }) {
  const { t } = useI18n();
  const options = [
    { value: "supplier" as const, icon: Building2, title: t.auth.supplier, desc: t.auth.supplierDesc },
    { value: "buyer" as const, icon: ShoppingBag, title: t.auth.buyer, desc: t.auth.buyerDesc },
  ];
  return (
    <fieldset>
      <legend className="mb-2 text-[13px] font-medium text-foreground">{t.auth.iAm}</legend>
      <div className="grid grid-cols-2 gap-3">
        {options.map((o) => (
          <label
            key={o.value}
            className={cn(
              "relative flex cursor-pointer flex-col gap-2 rounded-xl border p-3.5 transition-colors",
              role === o.value ? "border-primary bg-primary-soft ring-1 ring-primary" : "border-border bg-white hover:border-border-strong",
            )}
          >
            <input type="radio" name={name} value={o.value} checked={role === o.value} onChange={() => onChange(o.value)} className="sr-only" />
            <o.icon className={cn("size-5", role === o.value ? "text-primary" : "text-subtle")} aria-hidden />
            <span className="text-sm font-semibold text-foreground">{o.title}</span>
            <span className="text-xs leading-snug text-muted">{o.desc}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function RegisterForm({ initialRole }: { initialRole: "buyer" | "supplier" }) {
  const { t, locale } = useI18n();
  const router = useRouter();
  const [role, setRole] = useState(initialRole);
  const [checkEmail, setCheckEmail] = useState<string | null>(null);
  const { pending, errors, onSubmit } = useActionForm(signUp, {
    onSuccess: (data) => {
      if (data?.checkEmail) setCheckEmail(data.checkEmail);
      else {
        router.replace(data?.next ?? "/dashboard");
        router.refresh();
      }
    },
  });

  if (checkEmail) {
    return (
      <div className="text-center">
        <span className="mx-auto flex size-12 items-center justify-center rounded-xl bg-primary-soft text-primary">
          <MailCheck className="size-6" aria-hidden />
        </span>
        <h1 className="mt-5 text-2xl font-semibold tracking-tight text-foreground">{t.auth.checkEmailTitle}</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted">{interpolate(t.auth.checkEmailDesc, { email: checkEmail })}</p>
        <Button asChild variant="secondary" className="mt-6">
          <Link href="/login">{t.auth.backToLogin}</Link>
        </Button>
      </div>
    );
  }

  return (
    <>
      <h1 className="text-2xl font-semibold tracking-tight text-foreground">{t.auth.registerTitle}</h1>
      <p className="mt-1.5 text-sm text-muted">{t.auth.registerSubtitle}</p>
      <form onSubmit={onSubmit} noValidate className="mt-7 space-y-4">
        <input type="hidden" name="locale" value={locale} />
        <RoleCards role={role} onChange={setRole} />
        <Field label={t.auth.fullName} htmlFor="full_name" error={errors.full_name}>
          <Input id="full_name" name="full_name" autoComplete="name" required maxLength={120} {...errProps(errors, "full_name")} />
        </Field>
        <Field label={t.auth.email} htmlFor="email" error={errors.email}>
          <Input id="email" name="email" type="email" autoComplete="email" required {...errProps(errors, "email")} />
        </Field>
        <Field label={t.auth.password} htmlFor="password" error={errors.password} hint={t.auth.passwordHint}>
          <Input id="password" name="password" type="password" autoComplete="new-password" required minLength={8} {...errProps(errors, "password")} />
        </Field>
        <Button type="submit" size="lg" className="w-full" loading={pending}>
          {pending ? t.auth.creatingAccount : t.auth.createAccount}
        </Button>
      </form>
      <OrDivider label={t.common.or} />
      <GoogleButton role={role} next={role === "supplier" ? "/dashboard/company" : "/dashboard"} />
      <p className="mt-6 text-center text-sm text-muted">
        {t.auth.haveAccount}{" "}
        <Link href="/login" className="font-medium text-primary hover:underline">
          {t.auth.signIn}
        </Link>
      </p>
    </>
  );
}
