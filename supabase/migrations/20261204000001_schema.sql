-- =============================================================================
-- ATLAS — B2B textile marketplace
-- Migration 1: core schema (tables, constraints, indexes, timestamps)
-- =============================================================================

create schema if not exists extensions;
create extension if not exists pgcrypto with schema extensions;
create extension if not exists pg_trgm with schema extensions;

-- -----------------------------------------------------------------------------
-- Shared helpers
-- -----------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- Supported currencies / units are kept as explicit check constraints so the
-- database itself rejects invalid values.

-- -----------------------------------------------------------------------------
-- companies — supplier (manufacturer) or buyer organisations
-- -----------------------------------------------------------------------------
create table public.companies (
  id                  uuid primary key default gen_random_uuid(),
  owner_id            uuid not null references auth.users (id) on delete cascade,
  kind                text not null check (kind in ('supplier', 'buyer')),
  name                text not null check (char_length(name) between 2 and 120),
  country             text not null check (country ~ '^[A-Z]{2}$'),
  city                text check (char_length(city) <= 80),
  description         text check (char_length(description) <= 4000),
  business_type       text check (business_type in (
                        'manufacturer', 'mill', 'garment_factory', 'trading_company',
                        'wholesaler', 'retailer', 'brand', 'sourcing_agent', 'other')),
  established_year    integer check (established_year between 1800 and 2100),
  production_capacity text check (char_length(production_capacity) <= 200),
  website             text check (char_length(website) <= 200),
  contact_email       text check (char_length(contact_email) <= 200),
  phone               text check (char_length(phone) <= 40),
  logo_url            text,
  cover_url           text,
  is_demo             boolean not null default false,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now(),
  constraint companies_one_per_owner unique (owner_id)
);
create index companies_kind_idx on public.companies (kind);
create index companies_country_idx on public.companies (country);
create index companies_name_trgm_idx on public.companies using gin (name extensions.gin_trgm_ops);

-- -----------------------------------------------------------------------------
-- profiles — one row per auth user
-- -----------------------------------------------------------------------------
create table public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  email       text,
  full_name   text check (char_length(full_name) <= 120),
  role        text check (role in ('supplier', 'buyer')),
  company_id  uuid references public.companies (id) on delete set null,
  job_title   text check (char_length(job_title) <= 120),
  phone       text check (char_length(phone) <= 40),
  avatar_url  text,
  locale      text check (locale in ('en', 'ru', 'uz')),
  is_demo     boolean not null default false,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index profiles_company_idx on public.profiles (company_id);

-- -----------------------------------------------------------------------------
-- categories
-- -----------------------------------------------------------------------------
create table public.categories (
  id          uuid primary key default gen_random_uuid(),
  slug        text not null unique check (slug ~ '^[a-z0-9-]+$'),
  name        text not null,
  sort_order  integer not null default 0,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

-- -----------------------------------------------------------------------------
-- products
-- -----------------------------------------------------------------------------
create table public.products (
  id                  uuid primary key default gen_random_uuid(),
  company_id          uuid not null references public.companies (id) on delete cascade,
  category_id         uuid not null references public.categories (id),
  title               text not null check (char_length(title) between 3 and 160),
  description         text not null default '' check (char_length(description) <= 5000),
  price_min           numeric(14, 2) not null check (price_min >= 0),
  price_max           numeric(14, 2) check (price_max is null or price_max >= price_min),
  currency            text not null default 'USD' check (currency in ('USD', 'EUR', 'UZS')),
  unit                text not null default 'piece'
                        check (unit in ('piece', 'meter', 'yard', 'kg', 'set', 'roll')),
  moq                 integer not null check (moq > 0),
  material            text check (char_length(material) <= 120),
  composition         text check (char_length(composition) <= 200),
  colors              text[] not null default '{}',
  production_capacity text check (char_length(production_capacity) <= 200),
  country_of_origin   text check (country_of_origin ~ '^[A-Z]{2}$'),
  status              text not null default 'draft' check (status in ('draft', 'published')),
  is_demo             boolean not null default false,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);
create index products_company_idx on public.products (company_id);
create index products_category_idx on public.products (category_id);
create index products_status_created_idx on public.products (status, created_at desc);
create index products_price_idx on public.products (price_min);
create index products_moq_idx on public.products (moq);
create index products_title_trgm_idx on public.products using gin (title extensions.gin_trgm_ops);

-- -----------------------------------------------------------------------------
-- product_images
-- -----------------------------------------------------------------------------
create table public.product_images (
  id            uuid primary key default gen_random_uuid(),
  product_id    uuid not null references public.products (id) on delete cascade,
  url           text not null,
  storage_path  text,
  position      integer not null default 0,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
create index product_images_product_idx on public.product_images (product_id, position);

-- -----------------------------------------------------------------------------
-- rfqs — requests for quotation (buyer -> supplier)
-- -----------------------------------------------------------------------------
create sequence public.rfq_reference_seq start 1001;

create table public.rfqs (
  id                   uuid primary key default gen_random_uuid(),
  reference            text not null unique
                         default ('RFQ-' || lpad(nextval('public.rfq_reference_seq')::text, 6, '0')),
  buyer_id             uuid not null references public.profiles (id) on delete cascade,
  buyer_company_id     uuid references public.companies (id) on delete set null,
  supplier_company_id  uuid not null references public.companies (id) on delete cascade,
  product_id           uuid references public.products (id) on delete set null,
  product_name         text not null check (char_length(product_name) between 2 and 160),
  description          text check (char_length(description) <= 4000),
  quantity             numeric(14, 2) not null check (quantity > 0),
  unit                 text not null check (unit in ('piece', 'meter', 'yard', 'kg', 'set', 'roll')),
  target_price         numeric(14, 2) check (target_price is null or target_price >= 0),
  currency             text not null default 'USD' check (currency in ('USD', 'EUR', 'UZS')),
  destination_country  text not null check (destination_country ~ '^[A-Z]{2}$'),
  delivery_date        date,
  requirements         text check (char_length(requirements) <= 4000),
  status               text not null default 'pending'
                         check (status in ('pending', 'quoted', 'accepted', 'rejected', 'expired')),
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now()
);
create index rfqs_buyer_idx on public.rfqs (buyer_id, created_at desc);
create index rfqs_supplier_idx on public.rfqs (supplier_company_id, created_at desc);
create index rfqs_status_idx on public.rfqs (status);

-- -----------------------------------------------------------------------------
-- quotations — supplier responses to RFQs
-- -----------------------------------------------------------------------------
create table public.quotations (
  id                    uuid primary key default gen_random_uuid(),
  rfq_id                uuid not null references public.rfqs (id) on delete cascade,
  supplier_company_id   uuid not null references public.companies (id) on delete cascade,
  created_by            uuid references public.profiles (id) on delete set null,
  unit_price            numeric(14, 2) not null check (unit_price > 0),
  currency              text not null check (currency in ('USD', 'EUR', 'UZS')),
  moq                   integer check (moq is null or moq > 0),
  production_time_days  integer not null check (production_time_days between 1 and 730),
  valid_until           date not null,
  message               text check (char_length(message) <= 4000),
  status                text not null default 'pending'
                          check (status in ('pending', 'accepted', 'rejected', 'expired')),
  responded_at          timestamptz,
  created_at            timestamptz not null default now(),
  updated_at            timestamptz not null default now()
);
create index quotations_rfq_idx on public.quotations (rfq_id, created_at desc);
create index quotations_supplier_idx on public.quotations (supplier_company_id, created_at desc);

-- -----------------------------------------------------------------------------
-- orders, order_items, order_events
-- -----------------------------------------------------------------------------
create sequence public.order_number_seq start 1001;

create table public.orders (
  id                   uuid primary key default gen_random_uuid(),
  order_number         text not null unique
                         default ('ATL-' || lpad(nextval('public.order_number_seq')::text, 6, '0')),
  buyer_id             uuid not null references public.profiles (id) on delete cascade,
  buyer_company_id     uuid references public.companies (id) on delete set null,
  supplier_company_id  uuid not null references public.companies (id) on delete cascade,
  rfq_id               uuid references public.rfqs (id) on delete set null,
  quotation_id         uuid unique references public.quotations (id) on delete set null,
  reorder_of           uuid references public.orders (id) on delete set null,
  currency             text not null check (currency in ('USD', 'EUR', 'UZS')),
  total_amount         numeric(16, 2) not null check (total_amount >= 0),
  expected_delivery    date,
  status               text not null default 'pending_confirmation'
                         check (status in ('pending_confirmation', 'confirmed', 'in_production',
                                           'ready_for_shipment', 'shipped', 'completed', 'cancelled')),
  notes                text check (char_length(notes) <= 2000),
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now()
);
create index orders_buyer_idx on public.orders (buyer_id, created_at desc);
create index orders_supplier_idx on public.orders (supplier_company_id, created_at desc);
create index orders_status_idx on public.orders (status);

create table public.order_items (
  id            uuid primary key default gen_random_uuid(),
  order_id      uuid not null references public.orders (id) on delete cascade,
  product_id    uuid references public.products (id) on delete set null,
  product_name  text not null,
  quantity      numeric(14, 2) not null check (quantity > 0),
  unit          text not null check (unit in ('piece', 'meter', 'yard', 'kg', 'set', 'roll')),
  unit_price    numeric(14, 2) not null check (unit_price >= 0),
  line_total    numeric(16, 2) generated always as (round(quantity * unit_price, 2)) stored,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
create index order_items_order_idx on public.order_items (order_id);
create index order_items_product_idx on public.order_items (product_id);

create table public.order_events (
  id          uuid primary key default gen_random_uuid(),
  order_id    uuid not null references public.orders (id) on delete cascade,
  status      text not null,
  actor_id    uuid references public.profiles (id) on delete set null,
  note        text check (char_length(note) <= 1000),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index order_events_order_idx on public.order_events (order_id, created_at);

-- -----------------------------------------------------------------------------
-- conversations & messages
-- -----------------------------------------------------------------------------
create table public.conversations (
  id                   uuid primary key default gen_random_uuid(),
  buyer_id             uuid not null references public.profiles (id) on delete cascade,
  supplier_company_id  uuid not null references public.companies (id) on delete cascade,
  product_id           uuid references public.products (id) on delete set null,
  last_message_at      timestamptz,
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now(),
  constraint conversations_pair_unique unique (buyer_id, supplier_company_id)
);
create index conversations_supplier_idx on public.conversations (supplier_company_id, last_message_at desc);
create index conversations_buyer_idx on public.conversations (buyer_id, last_message_at desc);

create table public.messages (
  id               uuid primary key default gen_random_uuid(),
  conversation_id  uuid not null references public.conversations (id) on delete cascade,
  sender_id        uuid not null references public.profiles (id) on delete cascade,
  body             text not null check (char_length(btrim(body)) between 1 and 4000),
  read_at          timestamptz,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);
create index messages_conversation_idx on public.messages (conversation_id, created_at);

-- -----------------------------------------------------------------------------
-- CRM: customers & customer_notes (private to the owning supplier)
-- -----------------------------------------------------------------------------
create table public.customers (
  id                   uuid primary key default gen_random_uuid(),
  supplier_company_id  uuid not null references public.companies (id) on delete cascade,
  buyer_id             uuid references public.profiles (id) on delete set null,
  buyer_company_id     uuid references public.companies (id) on delete set null,
  name                 text not null check (char_length(name) between 1 and 120),
  company_name         text check (char_length(company_name) <= 120),
  country              text check (country ~ '^[A-Z]{2}$'),
  email                text check (char_length(email) <= 200),
  phone                text check (char_length(phone) <= 40),
  status               text not null default 'new_lead'
                         check (status in ('new_lead', 'contacted', 'negotiating', 'converted', 'inactive')),
  potential_value      numeric(16, 2) check (potential_value is null or potential_value >= 0),
  currency             text not null default 'USD' check (currency in ('USD', 'EUR', 'UZS')),
  source               text not null default 'manual' check (source in ('rfq', 'message', 'order', 'manual')),
  last_contact_at      timestamptz,
  next_follow_up       date,
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now()
);
create unique index customers_supplier_buyer_unique
  on public.customers (supplier_company_id, buyer_id) where buyer_id is not null;
create index customers_supplier_status_idx on public.customers (supplier_company_id, status);
create index customers_follow_up_idx on public.customers (supplier_company_id, next_follow_up);

create table public.customer_notes (
  id           uuid primary key default gen_random_uuid(),
  customer_id  uuid not null references public.customers (id) on delete cascade,
  author_id    uuid references public.profiles (id) on delete set null,
  body         text not null check (char_length(btrim(body)) between 1 and 4000),
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
create index customer_notes_customer_idx on public.customer_notes (customer_id, created_at desc);

-- -----------------------------------------------------------------------------
-- favorites, product_views, notifications
-- -----------------------------------------------------------------------------
create table public.favorites (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references public.profiles (id) on delete cascade,
  product_id  uuid not null references public.products (id) on delete cascade,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  constraint favorites_unique unique (user_id, product_id)
);
create index favorites_product_idx on public.favorites (product_id);

create table public.product_views (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references public.profiles (id) on delete cascade,
  product_id  uuid not null references public.products (id) on delete cascade,
  viewed_at   timestamptz not null default now(),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  constraint product_views_unique unique (user_id, product_id)
);
create index product_views_user_idx on public.product_views (user_id, viewed_at desc);

-- Notifications store a type + structured data; the UI renders them in the
-- user's language, so nothing language-specific is stored here.
create table public.notifications (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references public.profiles (id) on delete cascade,
  type        text not null check (type in (
                'rfq_received', 'quotation_received', 'quotation_accepted', 'quotation_rejected',
                'order_created', 'order_status_changed', 'message_received')),
  data        jsonb not null default '{}'::jsonb,
  link        text,
  read_at     timestamptz,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index notifications_user_idx on public.notifications (user_id, created_at desc);

-- -----------------------------------------------------------------------------
-- updated_at triggers
-- -----------------------------------------------------------------------------
do $$
declare
  t text;
begin
  foreach t in array array[
    'companies', 'profiles', 'categories', 'products', 'product_images', 'rfqs',
    'quotations', 'orders', 'order_items', 'order_events', 'conversations', 'messages',
    'customers', 'customer_notes', 'favorites', 'product_views', 'notifications'
  ] loop
    execute format(
      'create trigger %I before update on public.%I for each row execute function public.set_updated_at()',
      t || '_set_updated_at', t);
  end loop;
end;
$$;

-- -----------------------------------------------------------------------------
-- Reference data: categories
-- -----------------------------------------------------------------------------
insert into public.categories (slug, name, sort_order) values
  ('cotton-fabric',  'Cotton Fabric',           10),
  ('knitted-fabric', 'Knitted Fabric',          20),
  ('woven-fabric',   'Woven Fabric',            30),
  ('t-shirts',       'T-Shirts',                40),
  ('hoodies',        'Hoodies',                 50),
  ('denim',          'Denim',                   60),
  ('home-textiles',  'Home Textiles',           70),
  ('towels',         'Towels',                  80),
  ('bed-linen',      'Bed Linen',               90),
  ('workwear',       'Workwear',               100),
  ('other',          'Other Textile Products', 110)
on conflict (slug) do nothing;
