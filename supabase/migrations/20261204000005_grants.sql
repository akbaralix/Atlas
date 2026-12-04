-- =============================================================================
-- ATLAS — explicit API privileges
-- Newer Supabase projects do not expose new tables to the Data API by default,
-- so privileges are granted explicitly here. Row Level Security still decides
-- which rows each role can see or change; these grants only open the door.
-- =============================================================================

grant usage on schema public to anon, authenticated;

-- Public catalogue (anonymous visitors). RLS limits this to suppliers and
-- published products.
grant select on public.categories, public.companies, public.products, public.product_images to anon;

-- Signed-in users: table access governed by RLS policies.
grant select, insert, update, delete on all tables in schema public to authenticated;

-- Orders and their items/history are written only by SECURITY DEFINER functions.
revoke insert, update, delete on public.orders, public.order_items, public.order_events from authenticated;

-- Sequences used by column defaults (e.g. RFQ reference numbers).
grant usage, select on all sequences in schema public to authenticated;

-- Helper functions referenced inside RLS policies must be executable by the
-- roles those policies apply to.
grant execute on function public.current_company_id() to anon, authenticated;
grant execute on function public.current_user_role() to anon, authenticated;
grant execute on function public.is_company_member(uuid) to anon, authenticated;
grant execute on function public.is_counterparty_of_profile(uuid) to anon, authenticated;
grant execute on function public.is_counterparty_company(uuid) to anon, authenticated;
