// Row types mirroring supabase/migrations. Kept hand-written and minimal.

export type Role = "supplier" | "buyer";
export type Currency = "USD" | "EUR" | "UZS";
export type Unit = "piece" | "meter" | "yard" | "kg" | "set" | "roll";
export type ProductStatus = "draft" | "published";
export type RfqStatus = "pending" | "quoted" | "accepted" | "rejected" | "expired";
export type QuotationStatus = "pending" | "accepted" | "rejected" | "expired";
export type OrderStatus =
  | "pending_confirmation"
  | "confirmed"
  | "in_production"
  | "ready_for_shipment"
  | "shipped"
  | "completed"
  | "cancelled";
export type CustomerStatus = "new_lead" | "contacted" | "negotiating" | "converted" | "inactive";
export type BusinessType =
  | "manufacturer"
  | "mill"
  | "garment_factory"
  | "trading_company"
  | "wholesaler"
  | "retailer"
  | "brand"
  | "sourcing_agent"
  | "other";
export type NotificationType =
  | "rfq_received"
  | "quotation_received"
  | "quotation_accepted"
  | "quotation_rejected"
  | "order_created"
  | "order_status_changed"
  | "message_received";

export interface Profile {
  id: string;
  email: string | null;
  full_name: string | null;
  role: Role | null;
  company_id: string | null;
  job_title: string | null;
  phone: string | null;
  avatar_url: string | null;
  locale: string | null;
  is_demo: boolean;
}

export interface Company {
  id: string;
  owner_id: string;
  kind: Role;
  name: string;
  country: string;
  city: string | null;
  description: string | null;
  business_type: BusinessType | null;
  established_year: number | null;
  production_capacity: string | null;
  website: string | null;
  contact_email: string | null;
  phone: string | null;
  logo_url: string | null;
  cover_url: string | null;
  is_demo: boolean;
  created_at: string;
}

export interface Category {
  id: string;
  slug: string;
  name: string;
  sort_order: number;
}

export interface ProductImage {
  id: string;
  product_id: string;
  url: string;
  storage_path: string | null;
  position: number;
}

export interface Product {
  id: string;
  company_id: string;
  category_id: string;
  title: string;
  description: string;
  price_min: number;
  price_max: number | null;
  currency: Currency;
  unit: Unit;
  moq: number;
  material: string | null;
  composition: string | null;
  colors: string[];
  production_capacity: string | null;
  country_of_origin: string | null;
  status: ProductStatus;
  is_demo: boolean;
  created_at: string;
  updated_at: string;
}

export type ProductWithRelations = Product & {
  company: Pick<Company, "id" | "name" | "country" | "city" | "logo_url" | "is_demo"> | null;
  category: Pick<Category, "id" | "slug" | "name"> | null;
  images: Pick<ProductImage, "id" | "url" | "position" | "storage_path">[];
};

export interface Rfq {
  id: string;
  reference: string;
  buyer_id: string;
  buyer_company_id: string | null;
  supplier_company_id: string;
  product_id: string | null;
  product_name: string;
  description: string | null;
  quantity: number;
  unit: Unit;
  target_price: number | null;
  currency: Currency;
  destination_country: string;
  delivery_date: string | null;
  requirements: string | null;
  status: RfqStatus;
  created_at: string;
  updated_at: string;
}

export interface Quotation {
  id: string;
  rfq_id: string;
  supplier_company_id: string;
  created_by: string | null;
  unit_price: number;
  currency: Currency;
  moq: number | null;
  production_time_days: number;
  valid_until: string;
  message: string | null;
  status: QuotationStatus;
  responded_at: string | null;
  created_at: string;
}

export interface Order {
  id: string;
  order_number: string;
  buyer_id: string;
  buyer_company_id: string | null;
  supplier_company_id: string;
  rfq_id: string | null;
  quotation_id: string | null;
  reorder_of: string | null;
  currency: Currency;
  total_amount: number;
  expected_delivery: string | null;
  status: OrderStatus;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface OrderItem {
  id: string;
  order_id: string;
  product_id: string | null;
  product_name: string;
  quantity: number;
  unit: Unit;
  unit_price: number;
  line_total: number;
}

export interface OrderEvent {
  id: string;
  order_id: string;
  status: string;
  actor_id: string | null;
  note: string | null;
  created_at: string;
}

export interface Conversation {
  id: string;
  buyer_id: string;
  supplier_company_id: string;
  product_id: string | null;
  last_message_at: string | null;
  created_at: string;
}

export interface Message {
  id: string;
  conversation_id: string;
  sender_id: string;
  body: string;
  read_at: string | null;
  created_at: string;
}

export interface Customer {
  id: string;
  supplier_company_id: string;
  buyer_id: string | null;
  buyer_company_id: string | null;
  name: string;
  company_name: string | null;
  country: string | null;
  email: string | null;
  phone: string | null;
  status: CustomerStatus;
  potential_value: number | null;
  currency: Currency;
  source: "rfq" | "message" | "order" | "manual";
  last_contact_at: string | null;
  next_follow_up: string | null;
  created_at: string;
}

export interface CustomerNote {
  id: string;
  customer_id: string;
  author_id: string | null;
  body: string;
  created_at: string;
}

export interface Notification {
  id: string;
  user_id: string;
  type: NotificationType;
  data: Record<string, string>;
  link: string | null;
  read_at: string | null;
  created_at: string;
}

/** Result shape returned by every server action. Errors are i18n keys. */
export type ActionResult<T = undefined> =
  | { ok: true; data?: T }
  | { ok: false; error: string; fieldErrors?: Record<string, string> };
