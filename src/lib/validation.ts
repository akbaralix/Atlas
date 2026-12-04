import { z } from "zod";
import { BUSINESS_TYPES, CURRENCIES, CUSTOMER_STATUSES, MAX_PRODUCT_IMAGES, UNITS } from "@/lib/constants";

// Error messages are i18n keys ("validation.x" or "validation.x:param").
const REQ = "validation.required";

const blankToUndefined = (v: unknown) => (v === null || v === undefined || (typeof v === "string" && v.trim() === "") ? undefined : v);
const toNumber = (v: unknown) => {
  const b = blankToUndefined(v);
  if (b === undefined) return undefined;
  const n = typeof b === "number" ? b : Number(String(b).replace(",", "."));
  return Number.isNaN(n) ? b : n;
};

const reqText = (min: number, max: number) =>
  z.preprocess(
    (v) => (typeof v === "string" ? v.trim() : v ?? ""),
    z
      .string({ error: REQ })
      .min(1, { error: REQ })
      .min(min, { error: `validation.minLength:${min}` })
      .max(max, { error: `validation.maxLength:${max}` }),
  );

const optText = (max: number) =>
  z.preprocess(
    (v) => (typeof v === "string" && v.trim() !== "" ? v.trim() : undefined),
    z.string().max(max, { error: `validation.maxLength:${max}` }).optional(),
  );

const reqNumber = () => z.preprocess(toNumber, z.number({ error: (iss) => (iss.input === undefined ? REQ : "validation.invalidNumber") }));
const optNumber = () => z.preprocess(toNumber, z.number({ error: "validation.invalidNumber" }).optional());

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const uuid = () => z.string({ error: REQ }).regex(UUID_RE, { error: "validation.invalidChoice" });
const optUuid = () => z.preprocess(blankToUndefined, z.string().regex(UUID_RE, { error: "validation.invalidChoice" }).optional());
const country = () => z.string({ error: REQ }).regex(/^[A-Z]{2}$/, { error: REQ });
const optCountry = () => z.preprocess(blankToUndefined, z.string().regex(/^[A-Z]{2}$/, { error: "validation.invalidChoice" }).optional());
const enumOf = <T extends string>(values: readonly T[]) => z.enum(values as [T, ...T[]], { error: "validation.invalidChoice" });

const today = () => new Date().toISOString().slice(0, 10);
const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, { error: "validation.invalidDate" });
const optFutureDate = () =>
  z.preprocess(blankToUndefined, isoDate.refine((d) => d >= today(), { error: "validation.futureDate" }).optional());
const reqFutureDate = () =>
  z.preprocess((v) => blankToUndefined(v) ?? "", z.string().min(1, { error: REQ }).pipe(isoDate.refine((d) => d >= today(), { error: "validation.futureDate" })));
const optDate = () => z.preprocess(blankToUndefined, isoDate.optional());

const email = () =>
  z.preprocess((v) => (typeof v === "string" ? v.trim().toLowerCase() : v ?? ""), z.string().min(1, { error: REQ }).email({ error: "validation.invalidEmail" }).max(200));
const optEmail = () =>
  z.preprocess(
    (v) => (typeof v === "string" && v.trim() ? v.trim().toLowerCase() : undefined),
    z.string().email({ error: "validation.invalidEmail" }).max(200, { error: "validation.maxLength:200" }).optional(),
  );
const optUrl = () =>
  z.preprocess(
    (v) => {
      if (typeof v !== "string" || !v.trim()) return undefined;
      const s = v.trim();
      return /^https?:\/\//i.test(s) ? s : `https://${s}`;
    },
    z
      .string()
      .max(200, { error: "validation.maxLength:200" })
      .refine((s) => {
        try {
          const u = new URL(s);
          return (u.protocol === "https:" || u.protocol === "http:") && u.hostname.includes(".");
        } catch {
          return false;
        }
      }, { error: "validation.invalidUrl" })
      .optional(),
  );

export const loginSchema = z.object({
  email: email(),
  password: z.string({ error: REQ }).min(1, { error: REQ }),
});

export const registerSchema = z.object({
  full_name: reqText(2, 120),
  email: email(),
  password: z.string({ error: REQ }).min(8, { error: "validation.passwordMin" }).max(72, { error: "validation.maxLength:72" }),
  role: enumOf(["buyer", "supplier"] as const),
});

export const passwordSchema = z
  .object({
    password: z.string({ error: REQ }).min(8, { error: "validation.passwordMin" }).max(72, { error: "validation.maxLength:72" }),
    confirm: z.string({ error: REQ }),
  })
  .refine((d) => d.password === d.confirm, { error: "validation.passwordsMismatch", path: ["confirm"] });

export const rfqSchema = z.object({
  supplier_company_id: uuid(),
  product_id: optUuid(),
  product_name: reqText(2, 160),
  description: optText(4000),
  quantity: reqNumber().pipe(z.number().positive({ error: "validation.positive" }).max(1e11, { error: "validation.invalidNumber" })),
  unit: enumOf(UNITS),
  target_price: optNumber().pipe(z.number().nonnegative({ error: "validation.nonNegative" }).max(1e11).optional()),
  currency: enumOf(CURRENCIES),
  destination_country: country(),
  delivery_date: optFutureDate(),
  requirements: optText(4000),
});

export const quotationSchema = z.object({
  rfq_id: uuid(),
  unit_price: reqNumber().pipe(z.number().positive({ error: "validation.positive" }).max(1e11)),
  currency: enumOf(CURRENCIES),
  moq: optNumber().pipe(z.number().int({ error: "validation.integer" }).positive({ error: "validation.positive" }).optional()),
  production_time_days: reqNumber().pipe(
    z.number().int({ error: "validation.integer" }).min(1, { error: "validation.positive" }).max(730, { error: "validation.invalidNumber" }),
  ),
  valid_until: reqFutureDate(),
  message: optText(4000),
});

const imageItem = z.object({
  url: z.string().url(),
  storage_path: z.string().max(300).nullable().optional(),
});

export const productSchema = z
  .object({
    title: reqText(3, 160),
    description: optText(5000),
    category_id: uuid(),
    price_min: reqNumber().pipe(z.number().nonnegative({ error: "validation.nonNegative" }).max(1e11)),
    price_max: optNumber().pipe(z.number().nonnegative({ error: "validation.nonNegative" }).max(1e11).optional()),
    currency: enumOf(CURRENCIES),
    unit: enumOf(UNITS),
    moq: reqNumber().pipe(z.number().int({ error: "validation.integer" }).positive({ error: "validation.positive" }).max(2_000_000_000)),
    material: optText(120),
    composition: optText(200),
    colors: z.preprocess(
      (v) =>
        typeof v === "string"
          ? [...new Set(v.split(",").map((c) => c.trim()).filter(Boolean))]
          : [],
      z.array(z.string().max(40, { error: "validation.maxLength:40" })).max(20, { error: "validation.invalidChoice" }),
    ),
    production_capacity: optText(200),
    country_of_origin: optCountry(),
    status: enumOf(["draft", "published"] as const),
    images: z.preprocess((v) => {
      if (typeof v !== "string" || !v) return [];
      try {
        return JSON.parse(v);
      } catch {
        return [];
      }
    }, z.array(imageItem).max(MAX_PRODUCT_IMAGES, { error: `validation.tooManyImages:${MAX_PRODUCT_IMAGES}` })),
  })
  .refine((d) => d.price_max === undefined || d.price_max >= d.price_min, { error: "validation.priceRange", path: ["price_max"] });

export const companySchema = z.object({
  name: reqText(2, 120),
  country: country(),
  city: optText(80),
  description: optText(4000),
  business_type: z.preprocess(blankToUndefined, enumOf(BUSINESS_TYPES).optional()),
  established_year: optNumber().pipe(
    z.number().int({ error: "validation.invalidYear" }).min(1800, { error: "validation.invalidYear" }).max(new Date().getFullYear(), { error: "validation.invalidYear" }).optional(),
  ),
  production_capacity: optText(200),
  website: optUrl(),
  contact_email: optEmail(),
  phone: optText(40),
  logo_url: z.preprocess(blankToUndefined, z.string().url().optional()),
});

export const customerCreateSchema = z.object({
  name: reqText(1, 120),
  company_name: optText(120),
  country: optCountry(),
  email: optEmail(),
  phone: optText(40),
  status: enumOf(CUSTOMER_STATUSES),
  potential_value: optNumber().pipe(z.number().nonnegative({ error: "validation.nonNegative" }).max(1e13).optional()),
  currency: enumOf(CURRENCIES),
});

export const customerUpdateSchema = z.object({
  id: uuid(),
  status: enumOf(CUSTOMER_STATUSES),
  next_follow_up: optDate(),
  potential_value: optNumber().pipe(z.number().nonnegative({ error: "validation.nonNegative" }).max(1e13).optional()),
  currency: enumOf(CURRENCIES),
});

export const noteSchema = z.object({
  customer_id: uuid(),
  body: reqText(1, 4000),
});

export const messageSchema = z.object({
  conversation_id: uuid(),
  body: reqText(1, 4000),
});

export const profileSchema = z.object({
  full_name: reqText(1, 120),
  job_title: optText(120),
  phone: optText(40),
});

/** Turn a FormData into a plain object (last value wins). */
export function formToObject(formData: FormData): Record<string, FormDataEntryValue> {
  const obj: Record<string, FormDataEntryValue> = {};
  formData.forEach((value, key) => {
    obj[key] = value;
  });
  return obj;
}

/** Map zod issues to { field: i18nKey } (first issue per field). */
export function fieldErrors(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "_");
    if (!out[key]) out[key] = issue.message.startsWith("validation.") ? issue.message : "validation.invalidChoice";
  }
  return out;
}
