-- Two Swix skin products added to the shared catalogue (created_by null), at
-- the owner's request, so anyone with skin skis can find them under Add a wax.
--
-- Source: the owner's photographs of the bottles (November 2026). Swix's site
-- search returned only its home page, so only what the labels print is
-- entered:
--   * SKIN CLEANER: "Restores the function of the skins. To be used after
--     skiing." Fluor free. -> skin_cleaner, role cleaning.
--   * SKIN BOOST: "Improves the glide of the skin." Fluor free, 80 ml.
--     -> skin_care, role skin_care.
-- Neither prints a temperature range, so none is entered (like Vauhti's
-- CLEAN & GLIDE): they are care products, never matched against the snow.
-- Form 'liquid', as both are liquids in a bottle.
--
-- Safe to run twice: a product already in the shared catalogue is skipped
-- (where not exists: shared rows have created_by null, which a unique index
-- never matches, so on conflict would not fire).

insert into public.products (
  brand_id, created_by, name, category, form,
  published_temp_min_c, published_temp_max_c, temp_min_c, temp_max_c,
  snow_types, humidity_bands, fluoro_status, layer_roles, iron_temp_c, active
)
select
  b.id, null, v.name, v.category, 'liquid',
  null, null, null, null,
  '{}'::text[], '{}'::public.humidity_band[], 'fluoro_free'::public.fluoro_status,
  v.roles, null, true
from public.brands b
cross join (values
  ('Skin Cleaner', 'skin_cleaner', '{cleaning}'::text[]),
  ('Skin Boost',   'skin_care',    '{skin_care}'::text[])
) as v(name, category, roles)
where b.name = 'Swix' and b.created_by is null
  and not exists (
    select 1 from public.products p
    where p.brand_id = b.id and p.created_by is null and lower(p.name) = lower(v.name)
  );
