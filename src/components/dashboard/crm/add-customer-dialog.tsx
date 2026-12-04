"use client";

import { Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { createCustomer } from "@/actions/crm";
import { errProps, useActionForm } from "@/components/forms/use-action-form";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import { Field, Input, Select } from "@/components/ui/input";
import { COUNTRY_CODES, CURRENCIES, CUSTOMER_STATUSES } from "@/lib/constants";
import { compareNames, countryName } from "@/lib/i18n/format";
import { useI18n } from "@/lib/i18n/provider";

export function AddCustomerDialog() {
  const { t, locale } = useI18n();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const { pending, errors, onSubmit } = useActionForm(createCustomer, {
    successMessage: t.crm.created,
    onSuccess: (data) => {
      setOpen(false);
      if (data?.id) router.push(`/dashboard/customers/${data.id}`);
      router.refresh();
    },
  });
  const opt = { optional: true, optionalLabel: t.common.optional };
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>
          <Plus /> {t.crm.add}
        </Button>
      </DialogTrigger>
      <DialogContent title={t.crm.addTitle} description={t.crm.addDesc} closeLabel={t.common.close}>
        <form onSubmit={onSubmit} noValidate className="grid gap-4 sm:grid-cols-2">
          <Field label={t.crm.name} htmlFor="c_name" error={errors.name}>
            <Input id="c_name" name="name" required maxLength={120} {...errProps(errors, "name")} />
          </Field>
          <Field label={t.crm.companyName} htmlFor="c_company" error={errors.company_name} {...opt}>
            <Input id="c_company" name="company_name" maxLength={120} />
          </Field>
          <Field label={t.crm.email} htmlFor="c_email" error={errors.email} {...opt}>
            <Input id="c_email" name="email" type="email" {...errProps(errors, "email")} />
          </Field>
          <Field label={t.crm.phone} htmlFor="c_phone" error={errors.phone} {...opt}>
            <Input id="c_phone" name="phone" type="tel" maxLength={40} />
          </Field>
          <Field label={t.crm.country} htmlFor="c_country" error={errors.country} {...opt}>
            <Select id="c_country" name="country" defaultValue="">
              <option value="">—</option>
              {COUNTRY_CODES.map((c) => ({ c, n: countryName(c, locale) }))
                .sort((a, b) => compareNames(a.n, b.n, locale))
                .map(({ c, n }) => (
                  <option key={c} value={c}>
                    {n}
                  </option>
                ))}
            </Select>
          </Field>
          <Field label={t.crm.stage} htmlFor="c_status" error={errors.status}>
            <Select id="c_status" name="status" defaultValue="new_lead">
              {CUSTOMER_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {t.status.customer[s]}
                </option>
              ))}
            </Select>
          </Field>
          <Field label={t.crm.potentialValue} htmlFor="c_value" error={errors.potential_value} {...opt}>
            <Input id="c_value" name="potential_value" type="number" inputMode="decimal" min={0} step="0.01" {...errProps(errors, "potential_value")} />
          </Field>
          <Field label={t.rfq.currency} htmlFor="c_currency" error={errors.currency}>
            <Select id="c_currency" name="currency" defaultValue="USD">
              {CURRENCIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </Select>
          </Field>
          <div className="flex justify-end gap-2 border-t border-border pt-4 sm:col-span-2">
            <Button type="button" variant="secondary" onClick={() => setOpen(false)}>
              {t.common.cancel}
            </Button>
            <Button type="submit" loading={pending}>
              {t.common.save}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
