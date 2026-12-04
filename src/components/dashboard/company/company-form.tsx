"use client";

import { ImagePlus, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { saveCompany, setCompanyLogo } from "@/actions/company";
import { errProps, useActionForm } from "@/components/forms/use-action-form";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { Field, Input, Select, Textarea } from "@/components/ui/input";
import { Avatar } from "@/components/ui/misc";
import { BUSINESS_TYPES, COMPANY_LOGO_BUCKET, COUNTRY_CODES, LOGO_TYPES, MAX_LOGO_BYTES } from "@/lib/constants";
import { compareNames, countryName } from "@/lib/i18n/format";
import { useI18n } from "@/lib/i18n/provider";
import { translateKey } from "@/lib/i18n/translate";
import type { Company, Role } from "@/lib/types";
import { uploadImage } from "@/lib/upload";
import { interpolate } from "@/lib/utils";

export function LogoUploader({ company }: { company: Pick<Company, "id" | "name" | "logo_url"> }) {
  const { t } = useI18n();
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);

  async function onFile(file: File | undefined) {
    if (!file) return;
    setBusy(true);
    const res = await uploadImage(file, { bucket: COMPANY_LOGO_BUCKET, companyId: company.id, allowedTypes: LOGO_TYPES, maxBytes: MAX_LOGO_BYTES });
    if (!res.ok) {
      toast.error(res.error === "fileSize" ? interpolate(t.validation.fileSize, { size: MAX_LOGO_BYTES / 1024 / 1024 }) : res.error === "fileType" ? t.validation.fileType : t.errors.uploadFailed);
    } else {
      const saved = await setCompanyLogo({ url: res.url, path: res.path });
      if (saved.ok) {
        toast.success(t.company.saved);
        router.refresh();
      } else toast.error(translateKey(t, saved.error));
    }
    setBusy(false);
    if (fileRef.current) fileRef.current.value = "";
  }

  return (
    <div className="flex items-center gap-4">
      <Avatar name={company.name} src={company.logo_url} size={72} />
      <div>
        <div className="flex flex-wrap gap-2">
          <Button type="button" size="sm" variant="secondary" loading={busy} onClick={() => fileRef.current?.click()}>
            {!busy && <ImagePlus />} {company.logo_url ? t.company.replaceLogo : t.company.uploadLogo}
          </Button>
          {company.logo_url && (
            <Button
              type="button"
              size="sm"
              variant="danger-ghost"
              disabled={busy}
              onClick={async () => {
                setBusy(true);
                const res = await setCompanyLogo({ url: null, path: null });
                setBusy(false);
                if (res.ok) router.refresh();
                else toast.error(translateKey(t, res.error));
              }}
            >
              <Trash2 /> {t.company.removeLogo}
            </Button>
          )}
        </div>
        <p className="mt-2 text-xs text-subtle">{t.company.logoHint}</p>
        <input ref={fileRef} type="file" accept={LOGO_TYPES.join(",")} className="sr-only" tabIndex={-1} onChange={(e) => onFile(e.target.files?.[0])} />
      </div>
    </div>
  );
}

export function CompanyForm({ company, role, defaultEmail }: { company: Company | null; role: Role; defaultEmail?: string | null }) {
  const { t, locale } = useI18n();
  const router = useRouter();
  const { pending, errors, onSubmit } = useActionForm(saveCompany, {
    successMessage: company ? t.company.saved : t.company.created,
    onSuccess: () => router.refresh(),
  });
  const opt = { optional: true, optionalLabel: t.common.optional };
  const isSupplier = role === "supplier";

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-6">
      <Card>
        <CardHeader title={t.company.sectionIdentity} />
        <div className="grid gap-5 p-5 sm:grid-cols-2">
          {company && (
            <div className="sm:col-span-2">
              <p className="mb-2 text-[13px] font-medium text-foreground">{t.company.logo}</p>
              <LogoUploader company={company} />
            </div>
          )}
          <Field label={t.company.name} htmlFor="name" error={errors.name} className="sm:col-span-2">
            <Input id="name" name="name" defaultValue={company?.name} required maxLength={120} {...errProps(errors, "name")} />
          </Field>
          <Field label={t.company.country} htmlFor="country" error={errors.country}>
            <Select id="country" name="country" defaultValue={company?.country ?? ""} required {...errProps(errors, "country")}>
              <option value="" disabled>
                {t.rfq.selectCountry}
              </option>
              {COUNTRY_CODES.map((c) => ({ c, n: countryName(c, locale) }))
                .sort((a, b) => compareNames(a.n, b.n, locale))
                .map(({ c, n }) => (
                  <option key={c} value={c}>
                    {n}
                  </option>
                ))}
            </Select>
          </Field>
          <Field label={t.company.city} htmlFor="city" error={errors.city} {...opt}>
            <Input id="city" name="city" defaultValue={company?.city ?? ""} maxLength={80} />
          </Field>
          <Field label={t.company.description} htmlFor="description" error={errors.description} className="sm:col-span-2" {...opt}>
            <Textarea id="description" name="description" rows={5} defaultValue={company?.description ?? ""} placeholder={t.company.descriptionPlaceholder} maxLength={4000} />
          </Field>
        </div>
      </Card>

      <Card>
        <CardHeader title={t.company.sectionDetails} />
        <div className="grid gap-5 p-5 sm:grid-cols-2">
          <Field label={t.company.businessType} htmlFor="business_type" error={errors.business_type} {...opt}>
            <Select id="business_type" name="business_type" defaultValue={company?.business_type ?? ""}>
              <option value="">{t.company.selectBusinessType}</option>
              {BUSINESS_TYPES.map((b) => (
                <option key={b} value={b}>
                  {t.businessTypes[b]}
                </option>
              ))}
            </Select>
          </Field>
          <Field label={t.company.establishedYear} htmlFor="established_year" error={errors.established_year} {...opt}>
            <Input id="established_year" name="established_year" type="number" inputMode="numeric" min={1800} max={new Date().getFullYear()} defaultValue={company?.established_year ?? ""} {...errProps(errors, "established_year")} />
          </Field>
          {isSupplier && (
            <Field label={t.company.productionCapacity} htmlFor="production_capacity" error={errors.production_capacity} className="sm:col-span-2" {...opt}>
              <Input id="production_capacity" name="production_capacity" defaultValue={company?.production_capacity ?? ""} placeholder={t.company.productionCapacityPlaceholder} maxLength={200} />
            </Field>
          )}
        </div>
      </Card>

      <Card>
        <CardHeader title={t.company.sectionContact} />
        <div className="grid gap-5 p-5 sm:grid-cols-3">
          <Field label={t.company.website} htmlFor="website" error={errors.website} {...opt}>
            <Input id="website" name="website" defaultValue={company?.website ?? ""} placeholder="https://" {...errProps(errors, "website")} />
          </Field>
          <Field label={t.company.contactEmail} htmlFor="contact_email" error={errors.contact_email} {...opt}>
            <Input id="contact_email" name="contact_email" type="email" defaultValue={company?.contact_email ?? defaultEmail ?? ""} {...errProps(errors, "contact_email")} />
          </Field>
          <Field label={t.company.phone} htmlFor="phone" error={errors.phone} {...opt}>
            <Input id="phone" name="phone" type="tel" defaultValue={company?.phone ?? ""} maxLength={40} />
          </Field>
        </div>
      </Card>

      <div className="flex justify-end">
        <Button type="submit" loading={pending}>
          {company ? t.common.saveChanges : t.company.create}
        </Button>
      </div>
    </form>
  );
}
