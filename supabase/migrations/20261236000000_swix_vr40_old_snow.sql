-- Swix VR40 added to the shared catalogue, and the old-snow ranges of V30 Blue
-- and V45 Violet Special filled in, from photos of the owner's own tins
-- (28 November 2026). A label photo counts as the maker's print
-- (20261224000000, the Vauhti liquids, did the same).
--
-- Swix prints two ranges on a grip wax: the snowflake is new snow, the
-- crystal old or transformed snow. The first goes in published_temp_*, the
-- second in old_published_temp_* (20261213000000), both on Swix's air basis.
--
--   VR40 (Krystal line): "Fluorinated racing wax", new snow -2/-8 °C, old
--   snow -4/-12 °C. Swix has since replaced the fluorinated VR line with the
--   fluoro-free VP line, so VR40 is no longer sold; it is here for skiers who
--   still own it. "Fluorinated" with no level is stored as 'low'; either way
--   race plans never use it.
--   V30 Blue: tin prints new -2/-10 (already stored) and old -5/-15 °C.
--   V45 Violet Special: tin prints new 0/-3 (already stored) and old -2/-6 °C.
--
-- Safe to run twice.

insert into public.products (
  brand_id, created_by, name, category, form,
  published_temp_min_c, published_temp_max_c, old_published_temp_min_c, old_published_temp_max_c,
  snow_types, humidity_bands, fluoro_status, layer_roles, active
)
select b.id, null, 'VR40 Krystal Blue Fluor', 'hardwax', 'block', -8, -2, -12, -4,
  '{}'::text[], '{}'::public.humidity_band[], 'low'::public.fluoro_status, '{kick}'::text[], true
from public.brands b
where b.name = 'Swix' and b.created_by is null
  and not exists (
    select 1 from public.products p
    where p.brand_id = b.id and p.created_by is null and lower(p.name) = lower('VR40 Krystal Blue Fluor')
  );

update public.products p
set old_published_temp_min_c = v.o_min, old_published_temp_max_c = v.o_max
from public.brands b, (values
  ('V30 Blue Hardwax', -15::numeric, -5::numeric),
  ('V45 Violet Special Hardwax', -6, -2)
) as v(name, o_min, o_max)
where p.brand_id = b.id and b.name = 'Swix' and b.created_by is null
  and p.created_by is null and p.name = v.name
  and p.old_published_temp_min_c is null and p.old_published_temp_max_c is null;
