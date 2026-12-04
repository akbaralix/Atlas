-- =============================================================================
-- ATLAS — Migration 2: business logic, triggers, RPCs and Row Level Security
--
-- Principles
--  * RLS is enabled on every table. Nothing here disables it.
--  * Multi-row business transitions (accepting a quotation -> creating an order,
--    order status changes, reorders) run in SECURITY DEFINER functions that
--    perform their own explicit authorization checks against auth.uid().
--  * Internal helpers prefixed with "_" are not executable by API roles.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- Identity helpers (SECURITY DEFINER so they can be used inside RLS policies
-- without recursive policy evaluation)
-- -----------------------------------------------------------------------------
create or replace function public.current_company_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select company_id from public.profiles where id = auth.uid();
$$;

create or replace function public.current_user_role()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select role from public.profiles where id = auth.uid();
$$;

-- True when the current user is a member of the given supplier company.
create or replace function public.is_company_member(p_company_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select p_company_id is not null
     and exists (select 1 from public.profiles where id = auth.uid() and company_id = p_company_id);
$$;

-- True when the current user's company has a business relationship
-- (RFQ, order or conversation) with the given buyer profile.
create or replace function public.is_counterparty_of_profile(p_profile_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  with me as (select company_id from public.profiles where id = auth.uid())
  select exists (
    select 1 from me where me.company_id is not null and (
      exists (select 1 from public.rfqs r where r.buyer_id = p_profile_id and r.supplier_company_id = me.company_id)
      or exists (select 1 from public.orders o where o.buyer_id = p_profile_id and o.supplier_company_id = me.company_id)
      or exists (select 1 from public.conversations c where c.buyer_id = p_profile_id and c.supplier_company_id = me.company_id)
    )
  );
$$;

-- True when the given buyer company has a business relationship with the
-- current user's supplier company.
create or replace function public.is_counterparty_company(p_company_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  with me as (select company_id from public.profiles where id = auth.uid())
  select exists (
    select 1 from me where me.company_id is not null and (
      exists (select 1 from public.rfqs r where r.buyer_company_id = p_company_id and r.supplier_company_id = me.company_id)
      or exists (select 1 from public.orders o where o.buyer_company_id = p_company_id and o.supplier_company_id = me.company_id)
    )
  );
$$;

-- -----------------------------------------------------------------------------
-- Notifications helper (internal)
-- -----------------------------------------------------------------------------
create or replace function public._notify_company(p_company_id uuid, p_type text, p_data jsonb, p_link text)
returns void
language sql
security definer
set search_path = public
as $$
  insert into public.notifications (user_id, type, data, link)
  select id, p_type, p_data, p_link from public.profiles where company_id = p_company_id;
$$;

create or replace function public._notify_user(p_user_id uuid, p_type text, p_data jsonb, p_link text)
returns void
language sql
security definer
set search_path = public
as $$
  insert into public.notifications (user_id, type, data, link) values (p_user_id, p_type, p_data, p_link);
$$;

-- -----------------------------------------------------------------------------
-- Auth: create a profile for every new auth user (email or OAuth)
-- -----------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_role text := new.raw_user_meta_data ->> 'role';
  v_locale text := new.raw_user_meta_data ->> 'locale';
begin
  if v_role not in ('supplier', 'buyer') then v_role := null; end if;
  if v_locale not in ('en', 'ru', 'uz') then v_locale := null; end if;

  insert into public.profiles (id, email, full_name, role, avatar_url, locale, is_demo)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name'),
    v_role,
    new.raw_user_meta_data ->> 'avatar_url',
    v_locale,
    coalesce((new.raw_user_meta_data ->> 'is_demo')::boolean, false)
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Profiles: role is chosen once; company link must point to a company the
-- user owns; demo flag and email are not user-editable.
create or replace function public.guard_profile_update()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if old.role is not null and new.role is distinct from old.role then
    raise exception 'role_locked' using errcode = '42501';
  end if;
  if new.company_id is distinct from old.company_id and new.company_id is not null
     and not exists (select 1 from public.companies where id = new.company_id and owner_id = new.id) then
    raise exception 'company_not_owned' using errcode = '42501';
  end if;
  if auth.uid() is not null then
    new.is_demo := old.is_demo;
    new.email := old.email;
  end if;
  return new;
end;
$$;

create trigger profiles_guard_update
  before update on public.profiles
  for each row execute function public.guard_profile_update();

-- Companies: owner defaults to the caller, kind must match the owner's role,
-- and the owner's profile is linked automatically.
create or replace function public.before_company_insert()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_role text;
begin
  new.owner_id := coalesce(new.owner_id, auth.uid());
  select role into v_role from public.profiles where id = new.owner_id;
  if v_role is null then
    raise exception 'role_required' using errcode = '22023';
  end if;
  if new.kind is distinct from v_role then
    raise exception 'company_kind_mismatch' using errcode = '22023';
  end if;
  if auth.uid() is not null then
    new.is_demo := false;
  end if;
  return new;
end;
$$;

create trigger companies_before_insert
  before insert on public.companies
  for each row execute function public.before_company_insert();

create or replace function public.after_company_insert()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.profiles set company_id = new.id
   where id = new.owner_id and company_id is null;
  return new;
end;
$$;

create trigger companies_after_insert
  after insert on public.companies
  for each row execute function public.after_company_insert();

create or replace function public.guard_company_update()
returns trigger
language plpgsql
as $$
begin
  if new.owner_id is distinct from old.owner_id or new.kind is distinct from old.kind then
    raise exception 'immutable_company_fields' using errcode = '42501';
  end if;
  if auth.uid() is not null then
    new.is_demo := old.is_demo;
  end if;
  return new;
end;
$$;

create trigger companies_guard_update
  before update on public.companies
  for each row execute function public.guard_company_update();

-- Products: the demo flag is not settable through the API.
create or replace function public.guard_product_write()
returns trigger
language plpgsql
as $$
begin
  if auth.uid() is not null then
    if tg_op = 'INSERT' then
      new.is_demo := false;
    else
      new.is_demo := old.is_demo;
      if new.company_id is distinct from old.company_id then
        raise exception 'immutable_product_company' using errcode = '42501';
      end if;
    end if;
  end if;
  return new;
end;
$$;

create trigger products_guard_write
  before insert or update on public.products
  for each row execute function public.guard_product_write();

-- -----------------------------------------------------------------------------
-- CRM upsert used by RFQ / message / order triggers (internal)
-- -----------------------------------------------------------------------------
create or replace function public._touch_customer(
  p_supplier_company_id uuid,
  p_buyer_id uuid,
  p_source text,
  p_min_status text default null,
  p_potential numeric default null,
  p_currency text default null
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_profile record;
  v_company record;
  v_id uuid;
  v_rank_new int;
  v_status_rank constant text[] := array['inactive', 'new_lead', 'contacted', 'negotiating', 'converted'];
begin
  select * into v_profile from public.profiles where id = p_buyer_id;
  if not found then return null; end if;
  select * into v_company from public.companies where id = v_profile.company_id;

  insert into public.customers (
    supplier_company_id, buyer_id, buyer_company_id, name, company_name, country, email,
    status, potential_value, currency, source, last_contact_at)
  values (
    p_supplier_company_id, p_buyer_id, v_company.id,
    coalesce(nullif(v_profile.full_name, ''), split_part(v_profile.email, '@', 1), 'Buyer'),
    v_company.name, v_company.country, coalesce(v_company.contact_email, v_profile.email),
    coalesce(p_min_status, 'new_lead'), p_potential, coalesce(p_currency, 'USD'), p_source, now())
  on conflict (supplier_company_id, buyer_id) where buyer_id is not null
  do update set
    last_contact_at = now(),
    buyer_company_id = coalesce(public.customers.buyer_company_id, excluded.buyer_company_id),
    company_name = coalesce(public.customers.company_name, excluded.company_name),
    country = coalesce(public.customers.country, excluded.country)
  returning id into v_id;

  -- Advance the pipeline stage, never move it backwards (except reviving an
  -- inactive customer).
  if p_min_status is not null then
    v_rank_new := array_position(v_status_rank, p_min_status);
    update public.customers
       set status = p_min_status
     where id = v_id
       and array_position(v_status_rank, status) < v_rank_new;
  end if;

  if p_potential is not null then
    update public.customers
       set potential_value = p_potential,
           currency = coalesce(p_currency, currency)
     where id = v_id;
  end if;

  return v_id;
end;
$$;

-- -----------------------------------------------------------------------------
-- RFQs
-- -----------------------------------------------------------------------------
create or replace function public.before_rfq_insert()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_product record;
begin
  new.buyer_id := coalesce(new.buyer_id, auth.uid());
  select company_id into new.buyer_company_id from public.profiles where id = new.buyer_id;
  new.status := 'pending';

  if not exists (select 1 from public.companies where id = new.supplier_company_id and kind = 'supplier') then
    raise exception 'invalid_supplier' using errcode = '22023';
  end if;

  if new.product_id is not null then
    select company_id, status into v_product from public.products where id = new.product_id;
    if not found or v_product.company_id <> new.supplier_company_id then
      raise exception 'product_supplier_mismatch' using errcode = '22023';
    end if;
  end if;
  return new;
end;
$$;

create trigger rfqs_before_insert
  before insert on public.rfqs
  for each row execute function public.before_rfq_insert();

create or replace function public.after_rfq_insert()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  perform public._touch_customer(
    new.supplier_company_id, new.buyer_id, 'rfq', 'new_lead',
    case when new.target_price is not null then round(new.target_price * new.quantity, 2) end,
    new.currency);
  perform public._notify_company(
    new.supplier_company_id, 'rfq_received',
    jsonb_build_object('reference', new.reference, 'product', new.product_name),
    '/dashboard/inquiries/' || new.id);
  return new;
end;
$$;

create trigger rfqs_after_insert
  after insert on public.rfqs
  for each row execute function public.after_rfq_insert();

-- -----------------------------------------------------------------------------
-- Quotations
-- -----------------------------------------------------------------------------
create or replace function public.before_quotation_insert()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_rfq record;
begin
  select * into v_rfq from public.rfqs where id = new.rfq_id for update;
  if not found then
    raise exception 'rfq_not_found' using errcode = '22023';
  end if;
  if v_rfq.supplier_company_id <> new.supplier_company_id then
    raise exception 'rfq_not_addressed_to_company' using errcode = '42501';
  end if;
  if v_rfq.status not in ('pending', 'quoted') then
    raise exception 'rfq_closed' using errcode = '22023';
  end if;
  if new.valid_until < current_date then
    raise exception 'valid_until_in_past' using errcode = '22023';
  end if;
  new.created_by := coalesce(new.created_by, auth.uid());
  new.status := 'pending';
  new.responded_at := null;
  return new;
end;
$$;

create trigger quotations_before_insert
  before insert on public.quotations
  for each row execute function public.before_quotation_insert();

create or replace function public.after_quotation_insert()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_rfq record;
begin
  update public.rfqs set status = 'quoted' where id = new.rfq_id returning * into v_rfq;
  perform public._touch_customer(
    new.supplier_company_id, v_rfq.buyer_id, 'rfq', 'negotiating',
    round(new.unit_price * v_rfq.quantity, 2), new.currency);
  perform public._notify_user(
    v_rfq.buyer_id, 'quotation_received',
    jsonb_build_object('reference', v_rfq.reference, 'product', v_rfq.product_name),
    '/dashboard/inquiries/' || v_rfq.id);
  return new;
end;
$$;

create trigger quotations_after_insert
  after insert on public.quotations
  for each row execute function public.after_quotation_insert();

-- Accept or reject a quotation. Internal implementation takes the actor
-- explicitly; the public RPC passes auth.uid().
create or replace function public._respond_to_quotation(p_actor uuid, p_quotation_id uuid, p_accept boolean)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_q record;
  v_rfq record;
  v_order_id uuid;
  v_order_number text;
begin
  select * into v_q from public.quotations where id = p_quotation_id for update;
  if not found then
    raise exception 'quotation_not_found' using errcode = '22023';
  end if;
  select * into v_rfq from public.rfqs where id = v_q.rfq_id for update;
  if v_rfq.buyer_id is distinct from p_actor then
    raise exception 'not_authorized' using errcode = '42501';
  end if;
  if v_q.status <> 'pending' then
    raise exception 'quotation_not_pending' using errcode = '22023';
  end if;
  if v_q.valid_until < current_date then
    update public.quotations set status = 'expired' where id = v_q.id;
    if not exists (select 1 from public.quotations where rfq_id = v_rfq.id and status = 'pending') then
      update public.rfqs set status = 'expired' where id = v_rfq.id;
    end if;
    return null;
  end if;

  if not p_accept then
    update public.quotations set status = 'rejected', responded_at = now() where id = v_q.id;
    if not exists (select 1 from public.quotations where rfq_id = v_rfq.id and status = 'pending') then
      update public.rfqs set status = 'rejected' where id = v_rfq.id;
    end if;
    perform public._notify_company(
      v_q.supplier_company_id, 'quotation_rejected',
      jsonb_build_object('reference', v_rfq.reference, 'product', v_rfq.product_name),
      '/dashboard/inquiries/' || v_rfq.id);
    return null;
  end if;

  update public.quotations set status = 'accepted', responded_at = now() where id = v_q.id;
  update public.quotations set status = 'rejected', responded_at = now()
   where rfq_id = v_rfq.id and id <> v_q.id and status = 'pending';
  update public.rfqs set status = 'accepted' where id = v_rfq.id;

  insert into public.orders (
    buyer_id, buyer_company_id, supplier_company_id, rfq_id, quotation_id,
    currency, total_amount, expected_delivery, status)
  values (
    v_rfq.buyer_id, v_rfq.buyer_company_id, v_rfq.supplier_company_id, v_rfq.id, v_q.id,
    v_q.currency, round(v_q.unit_price * v_rfq.quantity, 2),
    greatest(coalesce(v_rfq.delivery_date, current_date), current_date + v_q.production_time_days),
    'pending_confirmation')
  returning id, order_number into v_order_id, v_order_number;

  insert into public.order_items (order_id, product_id, product_name, quantity, unit, unit_price)
  values (v_order_id, v_rfq.product_id, v_rfq.product_name, v_rfq.quantity, v_rfq.unit, v_q.unit_price);

  insert into public.order_events (order_id, status, actor_id, note)
  values (v_order_id, 'pending_confirmation', p_actor, 'quotation_accepted');

  perform public._touch_customer(
    v_rfq.supplier_company_id, v_rfq.buyer_id, 'order', 'converted',
    round(v_q.unit_price * v_rfq.quantity, 2), v_q.currency);

  perform public._notify_company(
    v_q.supplier_company_id, 'quotation_accepted',
    jsonb_build_object('reference', v_rfq.reference, 'order_number', v_order_number, 'product', v_rfq.product_name),
    '/dashboard/orders/' || v_order_id);

  return v_order_id;
end;
$$;

create or replace function public.respond_to_quotation(p_quotation_id uuid, p_accept boolean)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then
    raise exception 'not_authenticated' using errcode = '42501';
  end if;
  return public._respond_to_quotation(auth.uid(), p_quotation_id, p_accept);
end;
$$;

-- -----------------------------------------------------------------------------
-- Orders: status transitions and reorders
-- -----------------------------------------------------------------------------
create or replace function public._update_order_status(p_actor uuid, p_order_id uuid, p_status text, p_note text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_o record;
  v_is_supplier boolean;
  v_is_buyer boolean;
  v_allowed boolean := false;
begin
  select * into v_o from public.orders where id = p_order_id for update;
  if not found then
    raise exception 'order_not_found' using errcode = '22023';
  end if;

  v_is_supplier := exists (select 1 from public.profiles where id = p_actor and company_id = v_o.supplier_company_id);
  v_is_buyer := v_o.buyer_id = p_actor;
  if not (v_is_supplier or v_is_buyer) then
    raise exception 'not_authorized' using errcode = '42501';
  end if;

  if v_is_supplier then
    v_allowed := (v_o.status, p_status) in (
      ('pending_confirmation', 'confirmed'), ('pending_confirmation', 'cancelled'),
      ('confirmed', 'in_production'), ('confirmed', 'cancelled'),
      ('in_production', 'ready_for_shipment'), ('in_production', 'cancelled'),
      ('ready_for_shipment', 'shipped'),
      ('shipped', 'completed'));
  end if;
  if not v_allowed and v_is_buyer then
    v_allowed := (v_o.status, p_status) in (
      ('pending_confirmation', 'cancelled'),
      ('shipped', 'completed'));
  end if;
  if not v_allowed then
    raise exception 'invalid_status_transition' using errcode = '22023';
  end if;

  update public.orders set status = p_status where id = v_o.id;
  insert into public.order_events (order_id, status, actor_id, note)
  values (v_o.id, p_status, p_actor, nullif(btrim(coalesce(p_note, '')), ''));

  if v_is_supplier then
    perform public._notify_user(v_o.buyer_id, 'order_status_changed',
      jsonb_build_object('order_number', v_o.order_number, 'status', p_status),
      '/dashboard/orders/' || v_o.id);
  else
    perform public._notify_company(v_o.supplier_company_id, 'order_status_changed',
      jsonb_build_object('order_number', v_o.order_number, 'status', p_status),
      '/dashboard/orders/' || v_o.id);
  end if;
end;
$$;

create or replace function public.update_order_status(p_order_id uuid, p_status text, p_note text default null)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then
    raise exception 'not_authenticated' using errcode = '42501';
  end if;
  perform public._update_order_status(auth.uid(), p_order_id, p_status, p_note);
end;
$$;

-- Reorder: the buyer repeats a previous order at the previously agreed prices.
-- The new order starts in "pending_confirmation" so the supplier must confirm.
create or replace function public.reorder(p_order_id uuid)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_o record;
  v_new_id uuid;
  v_new_number text;
begin
  if auth.uid() is null then
    raise exception 'not_authenticated' using errcode = '42501';
  end if;
  select * into v_o from public.orders where id = p_order_id;
  if not found or v_o.buyer_id <> auth.uid() then
    raise exception 'not_authorized' using errcode = '42501';
  end if;

  insert into public.orders (buyer_id, buyer_company_id, supplier_company_id, reorder_of,
                             currency, total_amount, status, notes)
  values (v_o.buyer_id, v_o.buyer_company_id, v_o.supplier_company_id, v_o.id,
          v_o.currency, v_o.total_amount, 'pending_confirmation', null)
  returning id, order_number into v_new_id, v_new_number;

  insert into public.order_items (order_id, product_id, product_name, quantity, unit, unit_price)
  select v_new_id, product_id, product_name, quantity, unit, unit_price
    from public.order_items where order_id = v_o.id;

  insert into public.order_events (order_id, status, actor_id, note)
  values (v_new_id, 'pending_confirmation', auth.uid(), 'reorder');

  perform public._touch_customer(v_o.supplier_company_id, v_o.buyer_id, 'order', 'converted', null, null);
  perform public._notify_company(v_o.supplier_company_id, 'order_created',
    jsonb_build_object('order_number', v_new_number, 'reorder_of', v_o.order_number),
    '/dashboard/orders/' || v_new_id);
  return v_new_id;
end;
$$;

-- -----------------------------------------------------------------------------
-- Messaging
-- -----------------------------------------------------------------------------
-- Buyers open a conversation with a supplier company; supplier members open
-- one with a buyer they already have a CRM relationship with.
create or replace function public.get_or_create_conversation(
  p_supplier_company_id uuid default null,
  p_buyer_id uuid default null,
  p_product_id uuid default null
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_me record;
  v_buyer uuid;
  v_supplier uuid;
  v_id uuid;
begin
  select * into v_me from public.profiles where id = auth.uid();
  if not found then
    raise exception 'not_authenticated' using errcode = '42501';
  end if;

  if v_me.role = 'buyer' then
    v_buyer := v_me.id;
    v_supplier := p_supplier_company_id;
    if not exists (select 1 from public.companies where id = v_supplier and kind = 'supplier') then
      raise exception 'invalid_supplier' using errcode = '22023';
    end if;
  elsif v_me.role = 'supplier' and v_me.company_id is not null then
    v_supplier := v_me.company_id;
    v_buyer := p_buyer_id;
    if not exists (select 1 from public.customers
                    where supplier_company_id = v_supplier and buyer_id = v_buyer) then
      raise exception 'not_authorized' using errcode = '42501';
    end if;
  else
    raise exception 'not_authorized' using errcode = '42501';
  end if;

  insert into public.conversations (buyer_id, supplier_company_id, product_id)
  values (v_buyer, v_supplier, p_product_id)
  on conflict (buyer_id, supplier_company_id) do update
    set product_id = coalesce(excluded.product_id, public.conversations.product_id)
  returning id into v_id;
  return v_id;
end;
$$;

create or replace function public.after_message_insert()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_c record;
  v_from_buyer boolean;
begin
  update public.conversations set last_message_at = new.created_at
   where id = new.conversation_id returning * into v_c;
  v_from_buyer := new.sender_id = v_c.buyer_id;

  perform public._touch_customer(v_c.supplier_company_id, v_c.buyer_id, 'message',
    case when v_from_buyer then 'new_lead' else 'contacted' end, null, null);

  if v_from_buyer then
    perform public._notify_company(v_c.supplier_company_id, 'message_received',
      jsonb_build_object('conversation_id', v_c.id), '/dashboard/messages?c=' || v_c.id);
  else
    perform public._notify_user(v_c.buyer_id, 'message_received',
      jsonb_build_object('conversation_id', v_c.id), '/dashboard/messages?c=' || v_c.id);
  end if;
  return new;
end;
$$;

create trigger messages_after_insert
  after insert on public.messages
  for each row execute function public.after_message_insert();

create or replace function public.mark_conversation_read(p_conversation_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not exists (
    select 1 from public.conversations c
     where c.id = p_conversation_id
       and (c.buyer_id = auth.uid() or public.is_company_member(c.supplier_company_id))
  ) then
    raise exception 'not_authorized' using errcode = '42501';
  end if;
  update public.messages set read_at = now()
   where conversation_id = p_conversation_id and sender_id <> auth.uid() and read_at is null;
end;
$$;

-- -----------------------------------------------------------------------------
-- Function privileges: internal helpers are not callable through the API
-- -----------------------------------------------------------------------------
revoke execute on function public._notify_company(uuid, text, jsonb, text) from public, anon, authenticated;
revoke execute on function public._notify_user(uuid, text, jsonb, text) from public, anon, authenticated;
revoke execute on function public._touch_customer(uuid, uuid, text, text, numeric, text) from public, anon, authenticated;
revoke execute on function public._respond_to_quotation(uuid, uuid, boolean) from public, anon, authenticated;
revoke execute on function public._update_order_status(uuid, uuid, text, text) from public, anon, authenticated;

revoke execute on function public.respond_to_quotation(uuid, boolean) from public, anon;
revoke execute on function public.update_order_status(uuid, text, text) from public, anon;
revoke execute on function public.reorder(uuid) from public, anon;
revoke execute on function public.get_or_create_conversation(uuid, uuid, uuid) from public, anon;
revoke execute on function public.mark_conversation_read(uuid) from public, anon;
grant execute on function public.respond_to_quotation(uuid, boolean) to authenticated;
grant execute on function public.update_order_status(uuid, text, text) to authenticated;
grant execute on function public.reorder(uuid) to authenticated;
grant execute on function public.get_or_create_conversation(uuid, uuid, uuid) to authenticated;
grant execute on function public.mark_conversation_read(uuid) to authenticated;

-- =============================================================================
-- ROW LEVEL SECURITY
-- =============================================================================
alter table public.profiles        enable row level security;
alter table public.companies       enable row level security;
alter table public.categories      enable row level security;
alter table public.products        enable row level security;
alter table public.product_images  enable row level security;
alter table public.rfqs            enable row level security;
alter table public.quotations      enable row level security;
alter table public.orders          enable row level security;
alter table public.order_items     enable row level security;
alter table public.order_events    enable row level security;
alter table public.conversations   enable row level security;
alter table public.messages        enable row level security;
alter table public.customers       enable row level security;
alter table public.customer_notes  enable row level security;
alter table public.favorites       enable row level security;
alter table public.product_views   enable row level security;
alter table public.notifications   enable row level security;

-- profiles ---------------------------------------------------------------------
create policy "profiles: read own or counterparties"
  on public.profiles for select to authenticated
  using (id = auth.uid() or public.is_counterparty_of_profile(id)
         or (company_id is not null and company_id = public.current_company_id()));

create policy "profiles: insert own"
  on public.profiles for insert to authenticated
  with check (id = auth.uid());

create policy "profiles: update own"
  on public.profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());

-- companies --------------------------------------------------------------------
create policy "companies: suppliers are public"
  on public.companies for select to anon, authenticated
  using (kind = 'supplier');

create policy "companies: owner and counterparties read buyers"
  on public.companies for select to authenticated
  using (owner_id = auth.uid() or public.is_counterparty_company(id));

create policy "companies: owner inserts own"
  on public.companies for insert to authenticated
  with check (owner_id = auth.uid() and kind = public.current_user_role());

create policy "companies: owner updates own"
  on public.companies for update to authenticated
  using (owner_id = auth.uid()) with check (owner_id = auth.uid());

-- categories -------------------------------------------------------------------
create policy "categories: public read"
  on public.categories for select to anon, authenticated using (true);

-- products ---------------------------------------------------------------------
create policy "products: published are public"
  on public.products for select to anon, authenticated
  using (status = 'published');

create policy "products: supplier reads own"
  on public.products for select to authenticated
  using (public.is_company_member(company_id));

create policy "products: supplier inserts own"
  on public.products for insert to authenticated
  with check (public.current_user_role() = 'supplier' and public.is_company_member(company_id));

create policy "products: supplier updates own"
  on public.products for update to authenticated
  using (public.is_company_member(company_id))
  with check (public.is_company_member(company_id));

create policy "products: supplier deletes own"
  on public.products for delete to authenticated
  using (public.is_company_member(company_id));

-- product_images ---------------------------------------------------------------
create policy "product_images: visible with product"
  on public.product_images for select to anon, authenticated
  using (exists (select 1 from public.products p
                  where p.id = product_id
                    and (p.status = 'published' or public.is_company_member(p.company_id))));

create policy "product_images: supplier manages own"
  on public.product_images for all to authenticated
  using (exists (select 1 from public.products p where p.id = product_id and public.is_company_member(p.company_id)))
  with check (exists (select 1 from public.products p where p.id = product_id and public.is_company_member(p.company_id)));

-- rfqs -------------------------------------------------------------------------
create policy "rfqs: buyer or addressed supplier reads"
  on public.rfqs for select to authenticated
  using (buyer_id = auth.uid() or public.is_company_member(supplier_company_id));

create policy "rfqs: buyer creates own"
  on public.rfqs for insert to authenticated
  with check (buyer_id = auth.uid() and public.current_user_role() = 'buyer');

-- quotations -------------------------------------------------------------------
create policy "quotations: supplier or rfq buyer reads"
  on public.quotations for select to authenticated
  using (public.is_company_member(supplier_company_id)
         or exists (select 1 from public.rfqs r where r.id = rfq_id and r.buyer_id = auth.uid()));

create policy "quotations: addressed supplier creates"
  on public.quotations for insert to authenticated
  with check (public.current_user_role() = 'supplier'
              and public.is_company_member(supplier_company_id)
              and exists (select 1 from public.rfqs r
                           where r.id = rfq_id and r.supplier_company_id = quotations.supplier_company_id));

-- orders / order_items / order_events (writes only via RPCs) ---------------------
create policy "orders: parties read"
  on public.orders for select to authenticated
  using (buyer_id = auth.uid() or public.is_company_member(supplier_company_id));

create policy "order_items: parties read"
  on public.order_items for select to authenticated
  using (exists (select 1 from public.orders o where o.id = order_id
                   and (o.buyer_id = auth.uid() or public.is_company_member(o.supplier_company_id))));

create policy "order_events: parties read"
  on public.order_events for select to authenticated
  using (exists (select 1 from public.orders o where o.id = order_id
                   and (o.buyer_id = auth.uid() or public.is_company_member(o.supplier_company_id))));

-- conversations / messages -----------------------------------------------------
create policy "conversations: participants read"
  on public.conversations for select to authenticated
  using (buyer_id = auth.uid() or public.is_company_member(supplier_company_id));

create policy "messages: participants read"
  on public.messages for select to authenticated
  using (exists (select 1 from public.conversations c where c.id = conversation_id
                   and (c.buyer_id = auth.uid() or public.is_company_member(c.supplier_company_id))));

create policy "messages: participants send as themselves"
  on public.messages for insert to authenticated
  with check (sender_id = auth.uid()
              and exists (select 1 from public.conversations c where c.id = conversation_id
                            and (c.buyer_id = auth.uid() or public.is_company_member(c.supplier_company_id))));

-- customers / customer_notes (private CRM) -------------------------------------
create policy "customers: owning supplier only"
  on public.customers for all to authenticated
  using (public.is_company_member(supplier_company_id))
  with check (public.is_company_member(supplier_company_id) and public.current_user_role() = 'supplier');

create policy "customer_notes: owning supplier reads"
  on public.customer_notes for select to authenticated
  using (exists (select 1 from public.customers c where c.id = customer_id
                   and public.is_company_member(c.supplier_company_id)));

create policy "customer_notes: owning supplier writes"
  on public.customer_notes for insert to authenticated
  with check (author_id = auth.uid()
              and exists (select 1 from public.customers c where c.id = customer_id
                            and public.is_company_member(c.supplier_company_id)));

create policy "customer_notes: author deletes"
  on public.customer_notes for delete to authenticated
  using (author_id = auth.uid());

-- favorites / product_views / notifications -------------------------------------
create policy "favorites: own"
  on public.favorites for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "product_views: own"
  on public.product_views for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "notifications: own read"
  on public.notifications for select to authenticated
  using (user_id = auth.uid());

create policy "notifications: own update"
  on public.notifications for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "notifications: own delete"
  on public.notifications for delete to authenticated
  using (user_id = auth.uid());

-- -----------------------------------------------------------------------------
-- Realtime: stream new messages to conversation participants (RLS applies)
-- -----------------------------------------------------------------------------
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    execute 'alter publication supabase_realtime add table public.messages';
  end if;
end;
$$;
