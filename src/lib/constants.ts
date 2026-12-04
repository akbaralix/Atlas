import type {
  BusinessType,
  Currency,
  CustomerStatus,
  OrderStatus,
  QuotationStatus,
  RfqStatus,
  Role,
  Unit,
} from "@/lib/types";

export const CURRENCIES: Currency[] = ["USD", "EUR", "UZS"];
export const UNITS: Unit[] = ["piece", "meter", "yard", "kg", "set", "roll"];

export const CATEGORY_SLUGS = [
  "cotton-fabric",
  "knitted-fabric",
  "woven-fabric",
  "t-shirts",
  "hoodies",
  "denim",
  "home-textiles",
  "towels",
  "bed-linen",
  "workwear",
  "other",
] as const;
export type CategorySlug = (typeof CATEGORY_SLUGS)[number];

export const BUSINESS_TYPES: BusinessType[] = [
  "manufacturer",
  "mill",
  "garment_factory",
  "trading_company",
  "wholesaler",
  "retailer",
  "brand",
  "sourcing_agent",
  "other",
];

export const RFQ_STATUSES: RfqStatus[] = ["pending", "quoted", "accepted", "rejected", "expired"];
export const QUOTATION_STATUSES: QuotationStatus[] = ["pending", "accepted", "rejected", "expired"];
export const ORDER_STATUSES: OrderStatus[] = [
  "pending_confirmation",
  "confirmed",
  "in_production",
  "ready_for_shipment",
  "shipped",
  "completed",
  "cancelled",
];
export const ACTIVE_ORDER_STATUSES: OrderStatus[] = [
  "pending_confirmation",
  "confirmed",
  "in_production",
  "ready_for_shipment",
  "shipped",
];
export const CUSTOMER_STATUSES: CustomerStatus[] = [
  "new_lead",
  "contacted",
  "negotiating",
  "converted",
  "inactive",
];

/**
 * Order status transitions each party may perform. Mirrors the authorization
 * in public._update_order_status (the database is the source of truth).
 */
export const ORDER_TRANSITIONS: Record<Role, Partial<Record<OrderStatus, OrderStatus[]>>> = {
  supplier: {
    pending_confirmation: ["confirmed", "cancelled"],
    confirmed: ["in_production", "cancelled"],
    in_production: ["ready_for_shipment", "cancelled"],
    ready_for_shipment: ["shipped"],
    shipped: ["completed"],
  },
  buyer: {
    pending_confirmation: ["cancelled"],
    shipped: ["completed"],
  },
};

/** ISO 3166-1 alpha-2 codes offered in country pickers (names come from Intl.DisplayNames). */
export const COUNTRY_CODES = [
  "AE", "AF", "AM", "AR", "AT", "AU", "AZ", "BD", "BE", "BG", "BR", "BY", "CA", "CH", "CL", "CN",
  "CO", "CZ", "DE", "DK", "EG", "ES", "ET", "FI", "FR", "GB", "GE", "GR", "HK", "HU", "ID", "IE",
  "IL", "IN", "IR", "IT", "JO", "JP", "KE", "KG", "KR", "KZ", "LK", "LT", "LV", "MA", "MD", "MM",
  "MN", "MX", "MY", "NG", "NL", "NO", "NZ", "PE", "PH", "PK", "PL", "PT", "QA", "RO", "RS", "RU",
  "SA", "SE", "SG", "SK", "TH", "TJ", "TM", "TN", "TR", "TW", "UA", "US", "UZ", "VN", "ZA",
] as const;

export const PRODUCT_IMAGE_BUCKET = "product-images";
export const COMPANY_LOGO_BUCKET = "company-logos";
export const MAX_PRODUCT_IMAGE_BYTES = 5 * 1024 * 1024;
export const MAX_LOGO_BYTES = 2 * 1024 * 1024;
export const PRODUCT_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/avif"];
export const LOGO_TYPES = ["image/jpeg", "image/png", "image/webp", "image/svg+xml"];
export const MAX_PRODUCT_IMAGES = 6;

export const MARKETPLACE_PAGE_SIZE = 12;
