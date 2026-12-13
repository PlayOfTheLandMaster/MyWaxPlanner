-- One insert rule and one delete rule on venues, where there were two of each
-- (the performance advisor's "multiple permissive policies", 13 December 2026).
-- Two permissive rules are ORed for every row anyway; one rule saying the same
-- thing is checked once. Who may do what is unchanged:
--   your own venue (user_id is you), or
--   a shared venue (user_id null) when you are an admin.
-- share_admin_venue (a before-insert trigger) still clears user_id on an
-- admin's insert first, so an admin's new venue passes the second half.

drop policy if exists "insert own venues" on public.venues;
drop policy if exists "admins add shared venues" on public.venues;
create policy "insert own or, as admin, shared venues" on public.venues
  for insert to authenticated
  with check (
    user_id = (select auth.uid())
    or (user_id is null and exists (select 1 from public.app_admins a where a.user_id = (select auth.uid())))
  );

drop policy if exists "delete own venues" on public.venues;
drop policy if exists "admins delete shared venues" on public.venues;
create policy "delete own or, as admin, shared venues" on public.venues
  for delete to authenticated
  using (
    user_id = (select auth.uid())
    or (user_id is null and exists (select 1 from public.app_admins a where a.user_id = (select auth.uid())))
  );
