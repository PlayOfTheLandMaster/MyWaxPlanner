-- A picture on a shared catalogue wax, seen by everyone who searches for it,
-- set only by an admin from their own photographs. The makers' product photos
-- are theirs, so none is copied from their sites (the owner's decision).
--
-- products.photo_path is a key in the private catalogue-photos bucket:
-- <products.id>/<file>. Only a shared wax (created_by null) can have one;
-- a skier's own photo stays on their box row (user_products.photo_path),
-- which the app shows first.
--
-- Who may do what:
--   * read the pictures: anyone signed in (the bucket is private, so the app
--     signs each link, as for wax-photos);
--   * upload, replace or remove a picture: admins only (app_admins), enforced
--     on storage.objects;
--   * point a wax at a picture: set_catalogue_photo(), which checks the admin,
--     the wax being shared and the key being that wax's folder. There is no
--     update policy for admins on products, so this is the only way in and
--     no other shared column can change.

alter table public.products
  add column if not exists photo_path text
  check (photo_path is null or (created_by is null and split_part(photo_path, '/', 1) = id::text));

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'catalogue-photos', 'catalogue-photos', false, 10485760,
  array['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif']
)
on conflict (id) do nothing;

create policy "read catalogue photos" on storage.objects
  for select to authenticated
  using (bucket_id = 'catalogue-photos');
create policy "admins upload catalogue photos" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'catalogue-photos'
              and exists (select 1 from public.app_admins a where a.user_id = (select auth.uid())));
create policy "admins update catalogue photos" on storage.objects
  for update to authenticated
  using (bucket_id = 'catalogue-photos'
         and exists (select 1 from public.app_admins a where a.user_id = (select auth.uid())))
  with check (bucket_id = 'catalogue-photos'
              and exists (select 1 from public.app_admins a where a.user_id = (select auth.uid())));
create policy "admins delete catalogue photos" on storage.objects
  for delete to authenticated
  using (bucket_id = 'catalogue-photos'
         and exists (select 1 from public.app_admins a where a.user_id = (select auth.uid())));

-- Sets (or, with null, clears) a shared wax's picture. Returns the key it
-- replaced, so the caller can remove that file. Security definer because
-- products has no admin update policy; the checks below are the whole gate.
create or replace function public.set_catalogue_photo(p_product uuid, p_path text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  old_path text;
begin
  if not exists (select 1 from public.app_admins a where a.user_id = (select auth.uid())) then
    raise exception 'Only an admin can set a picture for everyone.';
  end if;
  select photo_path into old_path from public.products where id = p_product and created_by is null;
  if not found then
    raise exception 'That wax is not in the shared catalogue.';
  end if;
  if p_path is not null and split_part(p_path, '/', 1) <> p_product::text then
    raise exception 'That picture is not in this wax''s folder.';
  end if;
  update public.products set photo_path = p_path where id = p_product;
  return old_path;
end;
$$;

revoke all on function public.set_catalogue_photo(uuid, text) from public, anon;
grant execute on function public.set_catalogue_photo(uuid, text) to authenticated;
