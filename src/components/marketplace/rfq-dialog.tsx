"use client";

import { FileText } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { createRfq } from "@/actions/rfq";
import { errProps, useActionForm } from "@/components/forms/use-action-form";
import { Button, type ButtonProps } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogTrigger } from "@/components/ui/dialog";
import { Field, Input, Select, Textarea } from "@/components/ui/input";
import { COUNTRY_CODES, CURRENCIES, UNITS } from "@/lib/constants";
import { compareNames, countryName, todayISO } from "@/lib/i18n/format";
import { useI18n } from "@/lib/i18n/provider";
import type { Currency, Role, Unit } from "@/lib/types";
import { interpolate } from "@/lib/utils";

export function RfqDialog({
  supplierCompanyId,
  supplierName,
  productId,
  productName,
  defaultUnit = "piece",
  defaultCurrency = "USD",
  defaultQuantity,
  viewerRole,
  defaultCountry,
  triggerProps,
  triggerLabel,
  loginNext,
}: {
  supplierCompanyId: string;
  supplierName: string;
  productId?: string;
  productName?: string;
  defaultUnit?: Unit;
  defaultCurrency?: Currency;
  defaultQuantity?: number;
  viewerRole: Role | null | "anonymous";
  defaultCountry?: string | null;
  triggerProps?: ButtonProps;
  triggerLabel?: string;
  loginNext: string;
}) {
  const { t, locale } = useI18n();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const { pending, errors, onSubmit } = useActionForm(createRfq, {
    successMessage: t.rfq.success,
    onSuccess: (data) => {
      setOpen(false);
      if (data?.id) router.push(`/dashboard/inquiries/${data.id}`);
    },
  });
  const label = triggerLabel ?? t.product.requestQuote;

  if (viewerRole === "anonymous") {
    return (
      <Button asChild {...triggerProps}>
        <Link href={`/login?next=${encodeURIComponent(loginNext)}`}>
          <FileText aria-hidden /> {label}
        </Link>
      </Button>
    );
  }
  if (viewerRole !== "buyer") {
    return (
      <Button {...triggerProps} disabled title={t.product.supplierOnlyNotice}>
        <FileText aria-hidden /> {label}
      </Button>
    );
  }

  const countries = COUNTRY_CODES.map((c) => ({ c, name: countryName(c, locale) })).sort((a, b) => compareNames(a.name, b.name, locale));

  return (
    <Dialog open={open} onOpenChange={(o) => !pending && setOpen(o)}>
      <DialogTrigger asChild>
        <Button {...triggerProps}>
          <FileText aria-hidden /> {label}
        </Button>
      </DialogTrigger>
      <DialogContent title={t.rfq.title} description={interpolate(t.rfq.subtitle, { supplier: supplierName })} size="lg" closeLabel={t.common.close}>
        <form onSubmit={onSubmit} noValidate className="grid gap-4 sm:grid-cols-2">
          <input type="hidden" name="supplier_company_id" value={supplierCompanyId} />
          {productId && <input type="hidden" name="product_id" value={productId} />}
          <Field label={t.rfq.productRequired} htmlFor="product_name" error={errors.product_name} className="sm:col-span-2">
            <Input id="product_name" name="product_name" defaultValue={productName} required maxLength={160} {...errProps(errors, "product_name")} />
          </Field>
          <Field label={t.rfq.description} htmlFor="description" error={errors.description} optional optionalLabel={t.common.optional} className="sm:col-span-2">
            <Textarea id="description" name="description" rows={3} maxLength={4000} placeholder={t.rfq.descriptionPlaceholder} {...errProps(errors, "description")} />
          </Field>
          <div className="grid grid-cols-[1fr_130px] gap-3 sm:col-span-2 sm:grid-cols-[1fr_150px_1fr_110px]">
            <Field label={t.rfq.quantity} htmlFor="quantity" error={errors.quantity}>
              <Input id="quantity" name="quantity" type="number" min={1} step="any" inputMode="decimal" required defaultValue={defaultQuantity} {...errProps(errors, "quantity")} />
            </Field>
            <Field label={t.rfq.unit} htmlFor="unit" error={errors.unit}>
              <Select id="unit" name="unit" defaultValue={defaultUnit}>
                {UNITS.map((u) => (
                  <option key={u} value={u}>
                    {t.unitNames[u]}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label={t.rfq.targetPrice} htmlFor="target_price" error={errors.target_price} optional optionalLabel={t.common.optional}>
              <Input id="target_price" name="target_price" type="number" min={0} step="0.01" inputMode="decimal" {...errProps(errors, "target_price")} />
            </Field>
            <Field label={t.rfq.currency} htmlFor="currency" error={errors.currency}>
              <Select id="currency" name="currency" defaultValue={defaultCurrency}>
                {CURRENCIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </Select>
            </Field>
          </div>
          <Field label={t.rfq.destination} htmlFor="destination_country" error={errors.destination_country}>
            <Select id="destination_country" name="destination_country" defaultValue={defaultCountry ?? ""} required {...errProps(errors, "destination_country")}>
              <option value="" disabled>
                {t.rfq.selectCountry}
              </option>
              {countries.map(({ c, name }) => (
                <option key={c} value={c}>
                  {name}
                </option>
              ))}
            </Select>
          </Field>
          <Field label={t.rfq.deliveryDate} htmlFor="delivery_date" error={errors.delivery_date} optional optionalLabel={t.common.optional}>
            <Input id="delivery_date" name="delivery_date" type="date" min={todayISO()} {...errProps(errors, "delivery_date")} />
          </Field>
          <Field label={t.rfq.requirements} htmlFor="requirements" error={errors.requirements} optional optionalLabel={t.common.optional} className="sm:col-span-2">
            <Textarea id="requirements" name="requirements" rows={3} maxLength={4000} placeholder={t.rfq.requirementsPlaceholder} {...errProps(errors, "requirements")} />
          </Field>
          <DialogFooter className="mt-2 sm:col-span-2">
            <Button type="button" variant="secondary" onClick={() => setOpen(false)} disabled={pending}>
              {t.common.cancel}
            </Button>
            <Button type="submit" loading={pending}>
              {pending ? t.rfq.submitting : t.rfq.submit}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
