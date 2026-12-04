-- =============================================================================
-- ATLAS — Migration 3: Storage buckets and policies
--
-- Files are stored under "<company_id>/<filename>". Only members of that
-- company may upload, replace or delete objects in its folder. Buckets are
-- public-read so product images and logos can be shown on public pages.
-- File type and size are enforced by the bucket configuration (and validated
-- again in the application before upload).
-- =============================================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('product-images', 'product-images', true, 5242880,
   array['image/jpeg', 'image/png', 'image/webp', 'image/avif']),
  ('company-logos', 'company-logos', true, 2097152,
   array['image/jpeg', 'image/png', 'image/webp', 'image/svg+xml'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

create policy "atlas storage: public read"
  on storage.objects for select to anon, authenticated
  using (bucket_id in ('product-images', 'company-logos'));

create policy "atlas storage: company members upload to own folder"
  on storage.objects for insert to authenticated
  with check (
    bucket_id in ('product-images', 'company-logos')
    and public.current_company_id() is not null
    and (storage.foldername(name))[1] = public.current_company_id()::text
    and (bucket_id <> 'product-images' or public.current_user_role() = 'supplier')
  );

create policy "atlas storage: company members update own folder"
  on storage.objects for update to authenticated
  using (
    bucket_id in ('product-images', 'company-logos')
    and (storage.foldername(name))[1] = public.current_company_id()::text
  )
  with check (
    bucket_id in ('product-images', 'company-logos')
    and (storage.foldername(name))[1] = public.current_company_id()::text
  );

create policy "atlas storage: company members delete own folder"
  on storage.objects for delete to authenticated
  using (
    bucket_id in ('product-images', 'company-logos')
    and (storage.foldername(name))[1] = public.current_company_id()::text
  );
