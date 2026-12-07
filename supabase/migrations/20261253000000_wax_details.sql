-- The admin's wax spreadsheet (Account → Wax details): filling in the gaps in
-- iron temperature, snow types, snow humidity and the fluoro mark, a row a wax.
--
-- Shared catalogue waxes have deliberately no admin update policy (see
-- set_catalogue_photo, 20261226000000): a policy would open every shared
-- column. This function is the one door, and it changes those four columns
-- only. It accepts a shared wax from an admin, or the caller's own typed-in
-- wax (which the update policy already allows them to change); nothing else.
-- The table's own checks (iron 80 to 180, known snow types) still apply.

create or replace function public.set_wax_details(
  p_product uuid,
  p_iron smallint,
  p_snow_types text[],
  p_humidity public.humidity_band[],
  p_fluoro public.fluoro_status
)
returns void
language plpgsql
security definer
set search_path to ''
as $$
declare
  owner uuid;
begin
  select created_by into owner from public.products where id = p_product;
  if not found then
    raise exception 'That wax was not found.';
  end if;
  if owner is null then
    if not exists (select 1 from public.app_admins a where a.user_id = (select auth.uid())) then
      raise exception 'Only an admin can change a shared wax.';
    end if;
  elsif owner is distinct from (select auth.uid()) then
    raise exception 'That wax is not yours.';
  end if;
  update public.products
     set iron_temp_c = p_iron,
         snow_types = coalesce(p_snow_types, '{}'),
         humidity_bands = coalesce(p_humidity, '{}'),
         fluoro_status = coalesce(p_fluoro, 'unknown'),
         updated_at = now()
   where id = p_product;
end;
$$;

revoke all on function public.set_wax_details(uuid, smallint, text[], public.humidity_band[], public.fluoro_status) from public, anon;
grant execute on function public.set_wax_details(uuid, smallint, text[], public.humidity_band[], public.fluoro_status) to authenticated;
