"use client";

import { ImagePlus, Star, X } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { saveProduct } from "@/actions/products";
import { errProps, useActionForm } from "@/components/forms/use-action-form";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { Field, Input, Select, Textarea } from "@/components/ui/input";
import { COUNTRY_CODES, CURRENCIES, MAX_PRODUCT_IMAGE_BYTES, MAX_PRODUCT_IMAGES, PRODUCT_IMAGE_BUCKET, PRODUCT_IMAGE_TYPES, UNITS } from "@/lib/constants";
import { compareNames, countryName } from "@/lib/i18n/format";
import { useI18n } from "@/lib/i18n/provider";
import { isOptimizableImage } from "@/lib/images";
import type { Category, Product, ProductImage } from "@/lib/types";
import { uploadImage } from "@/lib/upload";
import { cn, interpolate } from "@/lib/utils";

type ImageItem = { url: string; storage_path: string | null };

export function ProductForm({
  companyId,
  categories,
  product,
  images: initialImages = [],
  defaultCountry,
}: {
  companyId: string;
  categories: Category[];
  product?: Product;
  images?: Pick<ProductImage, "url" | "storage_path" | "position">[];
  defaultCountry?: string;
}) {
  const { t, locale } = useI18n();
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const [images, setImages] = useState<ImageItem[]>(
    [...initialImages].sort((a, b) => a.position - b.position).map((i) => ({ url: i.url, storage_path: i.storage_path })),
  );
  const [uploading, setUploading] = useState(false);
  const { pending, errors, submit } = useActionForm(saveProduct, {
    successMessage: product ? t.products.updated : t.products.created,
    onSuccess: () => {
      router.push("/dashboard/products");
      router.refresh();
    },
  });

  async function onFiles(files: FileList | null) {
    if (!files?.length) return;
    const room = MAX_PRODUCT_IMAGES - images.length;
    if (room <= 0) {
      toast.error(interpolate(t.validation.tooManyImages, { max: MAX_PRODUCT_IMAGES }));
      return;
    }
    setUploading(true);
    const added: ImageItem[] = [];
    for (const file of Array.from(files).slice(0, room)) {
      const res = await uploadImage(file, { bucket: PRODUCT_IMAGE_BUCKET, companyId, allowedTypes: PRODUCT_IMAGE_TYPES, maxBytes: MAX_PRODUCT_IMAGE_BYTES });
      if (res.ok) added.push({ url: res.url, storage_path: res.path });
      else
        toast.error(
          `${file.name}: ${res.error === "fileSize" ? interpolate(t.validation.fileSize, { size: MAX_PRODUCT_IMAGE_BYTES / 1024 / 1024 }) : res.error === "fileType" ? t.validation.fileType : t.errors.uploadFailed}`,
        );
    }
    if (files.length > room) toast.error(interpolate(t.validation.tooManyImages, { max: MAX_PRODUCT_IMAGES }));
    setImages((prev) => [...prev, ...added]);
    setUploading(false);
    if (fileRef.current) fileRef.current.value = "";
  }

  const opt = { optional: true, optionalLabel: t.common.optional };
  const sortedCategories = [...categories].sort((a, b) => a.sort_order - b.sort_order);

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        const submitter = (e.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null;
        const fd = new FormData(e.currentTarget);
        fd.set("status", submitter?.value === "published" ? "published" : "draft");
        submit(fd);
      }}
      className="space-y-6"
    >
      {product && <input type="hidden" name="id" value={product.id} />}
      <input type="hidden" name="images" value={JSON.stringify(images)} />

      <Card>
        <CardHeader title={t.products.sectionBasics} />
        <div className="grid gap-5 p-5 sm:grid-cols-2">
          <Field label={t.products.fieldTitle} htmlFor="title" error={errors.title} className="sm:col-span-2">
            <Input id="title" name="title" defaultValue={product?.title} placeholder={t.products.fieldTitlePlaceholder} maxLength={160} required {...errProps(errors, "title")} />
          </Field>
          <Field label={t.products.fieldCategory} htmlFor="category_id" error={errors.category_id}>
            <Select id="category_id" name="category_id" defaultValue={product?.category_id ?? ""} required {...errProps(errors, "category_id")}>
              <option value="" disabled>
                {t.products.fieldSelectCategory}
              </option>
              {sortedCategories.map((c) => (
                <option key={c.id} value={c.id}>
                  {t.categories[c.slug as keyof typeof t.categories] ?? c.name}
                </option>
              ))}
            </Select>
          </Field>
          <Field label={t.products.fieldOrigin} htmlFor="country_of_origin" error={errors.country_of_origin} {...opt}>
            <Select id="country_of_origin" name="country_of_origin" defaultValue={product?.country_of_origin ?? defaultCountry ?? ""}>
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
          <Field label={t.products.fieldDescription} htmlFor="description" error={errors.description} className="sm:col-span-2" {...opt}>
            <Textarea id="description" name="description" rows={5} defaultValue={product?.description} placeholder={t.products.fieldDescriptionPlaceholder} maxLength={5000} />
          </Field>
        </div>
      </Card>

      <Card>
        <CardHeader title={t.products.sectionPricing} />
        <div className="grid gap-5 p-5 sm:grid-cols-2 lg:grid-cols-3">
          <Field label={t.products.fieldPriceMin} htmlFor="price_min" error={errors.price_min}>
            <Input id="price_min" name="price_min" type="number" inputMode="decimal" min={0} step="0.01" defaultValue={product?.price_min} required {...errProps(errors, "price_min")} />
          </Field>
          <Field label={t.products.fieldPriceMax} htmlFor="price_max" error={errors.price_max} {...opt}>
            <Input id="price_max" name="price_max" type="number" inputMode="decimal" min={0} step="0.01" defaultValue={product?.price_max ?? ""} {...errProps(errors, "price_max")} />
          </Field>
          <Field label={t.products.fieldCurrency} htmlFor="currency" error={errors.currency}>
            <Select id="currency" name="currency" defaultValue={product?.currency ?? "USD"}>
              {CURRENCIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </Select>
          </Field>
          <Field label={t.products.fieldMoq} htmlFor="moq" error={errors.moq}>
            <Input id="moq" name="moq" type="number" inputMode="numeric" min={1} step={1} defaultValue={product?.moq} required {...errProps(errors, "moq")} />
          </Field>
          <Field label={t.products.fieldUnit} htmlFor="unit" error={errors.unit}>
            <Select id="unit" name="unit" defaultValue={product?.unit ?? "piece"}>
              {UNITS.map((u) => (
                <option key={u} value={u}>
                  {t.unitNames[u]}
                </option>
              ))}
            </Select>
          </Field>
        </div>
      </Card>

      <Card>
        <CardHeader title={t.products.sectionSpecs} />
        <div className="grid gap-5 p-5 sm:grid-cols-2">
          <Field label={t.products.fieldMaterial} htmlFor="material" error={errors.material} {...opt}>
            <Input id="material" name="material" defaultValue={product?.material ?? ""} placeholder={t.products.fieldMaterialPlaceholder} maxLength={120} />
          </Field>
          <Field label={t.products.fieldComposition} htmlFor="composition" error={errors.composition} {...opt}>
            <Input id="composition" name="composition" defaultValue={product?.composition ?? ""} placeholder={t.products.fieldCompositionPlaceholder} maxLength={200} />
          </Field>
          <Field label={t.products.fieldColors} htmlFor="colors" error={errors.colors} hint={t.products.fieldColorsHint} {...opt}>
            <Input id="colors" name="colors" defaultValue={product?.colors.join(", ") ?? ""} placeholder={t.products.fieldColorsPlaceholder} />
          </Field>
          <Field label={t.products.fieldCapacity} htmlFor="production_capacity" error={errors.production_capacity} {...opt}>
            <Input id="production_capacity" name="production_capacity" defaultValue={product?.production_capacity ?? ""} placeholder={t.products.fieldCapacityPlaceholder} maxLength={200} />
          </Field>
        </div>
      </Card>

      <Card>
        <CardHeader title={t.products.sectionImages} description={t.products.imagesHint} />
        <div className="p-5">
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {images.map((img, i) => (
              <li key={img.url} className="group relative aspect-square overflow-hidden rounded-lg border border-border bg-surface">
                <Image src={img.url} alt="" fill sizes="160px" className="object-cover" unoptimized={!isOptimizableImage(img.url)} />
                {i === 0 && <span className="absolute left-1.5 top-1.5 rounded bg-navy/80 px-1.5 py-0.5 text-[11px] font-medium text-white">{t.products.cover}</span>}
                <div className="absolute inset-x-0 bottom-0 flex justify-end gap-1 bg-gradient-to-t from-navy/60 to-transparent p-1.5 opacity-100 sm:opacity-0 sm:transition-opacity sm:group-hover:opacity-100 sm:group-focus-within:opacity-100">
                  {i > 0 && (
                    <button
                      type="button"
                      className="rounded-md bg-white/90 p-1 text-foreground hover:bg-white"
                      title={t.products.makeCover}
                      aria-label={t.products.makeCover}
                      onClick={() => setImages((prev) => [prev[i], ...prev.filter((_, j) => j !== i)])}
                    >
                      <Star className="size-3.5" />
                    </button>
                  )}
                  <button
                    type="button"
                    className="rounded-md bg-white/90 p-1 text-danger hover:bg-white"
                    title={t.products.removeImage}
                    aria-label={t.products.removeImage}
                    onClick={() => setImages((prev) => prev.filter((_, j) => j !== i))}
                  >
                    <X className="size-3.5" />
                  </button>
                </div>
              </li>
            ))}
            {images.length < MAX_PRODUCT_IMAGES && (
              <li>
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  disabled={uploading}
                  className={cn(
                    "flex aspect-square w-full flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-border-strong bg-surface/50 text-[13px] text-muted transition-colors hover:border-primary hover:text-primary",
                    uploading && "cursor-wait opacity-70",
                  )}
                >
                  <ImagePlus className="size-5" aria-hidden />
                  {uploading ? t.products.uploading : t.products.uploadImages}
                </button>
              </li>
            )}
          </ul>
          <input ref={fileRef} type="file" accept={PRODUCT_IMAGE_TYPES.join(",")} multiple className="sr-only" tabIndex={-1} onChange={(e) => onFiles(e.target.files)} />
          {errors.images && <p className="mt-2 text-xs text-danger">{errors.images}</p>}
        </div>
      </Card>

      <div className="sticky bottom-0 -mx-4 flex flex-col-reverse gap-2 border-t border-border bg-white/90 px-4 py-3 backdrop-blur sm:mx-0 sm:flex-row sm:justify-end sm:rounded-xl sm:border">
        <Button asChild variant="ghost">
          <Link href="/dashboard/products">{t.common.cancel}</Link>
        </Button>
        <Button type="submit" name="status" value="draft" variant="secondary" disabled={pending || uploading}>
          {t.products.saveDraft}
        </Button>
        <Button type="submit" name="status" value="published" loading={pending} disabled={uploading}>
          {t.products.saveAndPublish}
        </Button>
      </div>
    </form>
  );
}
