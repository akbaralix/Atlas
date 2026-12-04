"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { sendQuotation } from "@/actions/rfq";
import { errProps, useActionForm } from "@/components/forms/use-action-form";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/input";
import { CURRENCIES } from "@/lib/constants";
import { todayISO } from "@/lib/i18n/format";
import { useI18n } from "@/lib/i18n/provider";
import type { Currency } from "@/lib/types";

export function QuotationForm({ rfqId, currency, quantity, revised }: { rfqId: string; currency: Currency; quantity: number; revised: boolean }) {
  const { t } = useI18n();
  const router = useRouter();
  const { pending, errors, onSubmit } = useActionForm(sendQuotation, {
    successMessage: t.inquiries.quotationSent,
    onSuccess: () => router.refresh(),
  });
  const [validDefault] = useState(() => new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10));
  const opt = { optional: true, optionalLabel: t.common.optional };
  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-4 sm:grid-cols-2">
      <input type="hidden" name="rfq_id" value={rfqId} />
      <Field label={t.inquiries.unitPrice} htmlFor="unit_price" error={errors.unit_price}>
        <Input id="unit_price" name="unit_price" type="number" inputMode="decimal" min={0} step="0.01" required {...errProps(errors, "unit_price")} />
      </Field>
      <Field label={t.rfq.currency} htmlFor="q_currency" error={errors.currency}>
        <Select id="q_currency" name="currency" defaultValue={currency}>
          {CURRENCIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </Select>
      </Field>
      <Field label={t.inquiries.moq} htmlFor="q_moq" error={errors.moq} {...opt}>
        <Input id="q_moq" name="moq" type="number" inputMode="numeric" min={1} step={1} placeholder={String(quantity)} {...errProps(errors, "moq")} />
      </Field>
      <Field label={t.inquiries.productionTime} htmlFor="production_time_days" error={errors.production_time_days}>
        <Input id="production_time_days" name="production_time_days" type="number" inputMode="numeric" min={1} max={730} step={1} required {...errProps(errors, "production_time_days")} />
      </Field>
      <Field label={t.inquiries.validUntil} htmlFor="valid_until" error={errors.valid_until} className="sm:col-span-2">
        <Input id="valid_until" name="valid_until" type="date" min={todayISO()} defaultValue={validDefault} required {...errProps(errors, "valid_until")} />
      </Field>
      <Field label={t.inquiries.message} htmlFor="q_message" error={errors.message} className="sm:col-span-2" {...opt}>
        <Textarea id="q_message" name="message" rows={4} maxLength={4000} placeholder={t.inquiries.messagePlaceholder} />
      </Field>
      <div className="sm:col-span-2">
        <Button type="submit" loading={pending}>
          {pending ? t.inquiries.sending : revised ? t.inquiries.sendRevised : t.inquiries.sendQuotation}
        </Button>
      </div>
    </form>
  );
}
