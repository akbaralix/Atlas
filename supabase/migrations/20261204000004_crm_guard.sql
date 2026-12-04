-- =============================================================================
-- ATLAS — CRM integrity guard
-- Direct API writes (role "authenticated") must never link a CRM record to a
-- platform buyer: that link grants messaging rights and profile visibility, so
-- it is only set by the trusted SECURITY DEFINER logic (RFQs, messages, orders).
-- =============================================================================

create or replace function public.guard_customer_write()
returns trigger
language plpgsql
as $$
begin
  if current_user in ('authenticated', 'anon') then
    if tg_op = 'INSERT' then
      new.buyer_id := null;
      new.buyer_company_id := null;
      new.source := 'manual';
    else
      new.buyer_id := old.buyer_id;
      new.buyer_company_id := old.buyer_company_id;
      new.source := old.source;
      if new.supplier_company_id is distinct from old.supplier_company_id then
        raise exception 'not_authorized' using errcode = '42501';
      end if;
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists customers_guard_write on public.customers;
create trigger customers_guard_write
  before insert or update on public.customers
  for each row execute function public.guard_customer_write();
