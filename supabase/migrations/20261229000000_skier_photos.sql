-- A photo for each skier and for the account holder, shown as a round picture
-- with the name under it wherever a skier is named or picked (the owner's
-- request); with none, a person's outline.
--
-- In the private skier-photos bucket under the account's own folder:
-- <user_id>/<skier id, or "me">/<file>. Only the account holder reaches it,
-- like wax-photos: a coach's athletes are children as often as not.

alter table public.skiers
  add column if not exists photo_path text
  check (photo_path is null or split_part(photo_path, '/', 1) = user_id::text);

alter table public.profiles
  add column if not exists photo_path text
  check (photo_path is null or split_part(photo_path, '/', 1) = id::text);

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'skier-photos', 'skier-photos', false, 10485760,
  array['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif']
)
on conflict (id) do nothing;

create policy "read own skier photos" on storage.objects
  for select to authenticated
  using (bucket_id = 'skier-photos'
         and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "upload own skier photos" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'skier-photos'
              and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "update own skier photos" on storage.objects
  for update to authenticated
  using (bucket_id = 'skier-photos'
         and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'skier-photos'
              and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "delete own skier photos" on storage.objects
  for delete to authenticated
  using (bucket_id = 'skier-photos'
         and (storage.foldername(name))[1] = (select auth.uid())::text);
