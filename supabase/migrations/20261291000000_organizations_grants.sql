-- An organization's owner cannot be changed, as 20261268000000 meant.
--
-- Hosted Supabase grants signed-in users everything on a new table, so the
-- column grants there took nothing away: on the live database user_id could
-- be updated, and an account calling the database directly could have handed
-- its own organization to another. (Nobody could read or change someone
-- else's: Row Level Security held.) Found and approved by the owner on 22
-- December 2026. Take everything back, then grant only what the app uses.
revoke all on public.organizations from authenticated;
grant select, insert on public.organizations to authenticated;
-- Every column but id, user_id and the dates. No delete: an organization is archived.
grant update (name, kind, city, contact_name, contact_email, contact_phone, notes, archived_at, logo_path)
  on public.organizations to authenticated;
