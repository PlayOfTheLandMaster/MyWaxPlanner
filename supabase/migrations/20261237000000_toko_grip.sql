-- Toko's Nordic grip line added to the shared catalogue (created_by null), at
-- the owner's request: grip waxes, klisters, klister sprays and the green
-- base waxes. Toko had no grip waxes in the catalogue before this.
--
-- Source: toko.ch, read 28 November 2026 through search results quoting its
-- own pages (All Grip Waxes, each product page, the PFC Free news page, and
-- Waxmanual_Skin_Tuning.pdf); the site refuses automated page requests.
--
-- Two ranges: each product page prints two °C ranges. The wax manual's
-- "Nordic grip line overview" labels the first one "Snow" (Grip Wax red:
-- "Snow -2 °C – -10 °C"); the second is the air range (red: 0 to -10 °C).
-- So, unlike Toko's glide waxes (20261126000000, one range, taken as air):
--   * published_temp_* holds the AIR range, on Toko's air basis;
--   * temp_min_c / temp_max_c hold the SNOW range, as Toko prints it.
-- The engine uses the snow range only when the skier measured the snow, else
-- the air range; a wax with no air range falls back to its snow range.
-- Where a page shows only one range (GripWax blue and X-Cold print the same
-- one twice; Klister blue, Base Wax green and Base Klister green show one),
-- it is the snow range, and the air range is left empty unless printed twice.
--
--   * Klister yellow's page prints "10 °C — -2 °C" with "38 °F — 28 °F"
--     beside it; 38 °F is +3 °C. The °C figure (+10) is stored as printed.
--   * Fluoro-free: the products Toko's PFC Free page lists (Base Wax green,
--     GripWax blue, GripWax X-Cold, the three klisters, Base Klister green,
--     both KlisterSprays). GripWax yellow and red are not shown there:
--     'unknown'.
--   * Snow types from each description: yellow grip wax "damp snow falls as
--     well as gritty, loose old snow" = falling, transformed, wet; red "new,
--     old and artificial snow" = all (empty); klister yellow "wet to moist" =
--     wet; klister red "damp to frozen" = transformed, icy, wet; klister blue
--     "icy" = icy.
--   * Base Wax green and Base Klister green are binders (base layers under
--     grip wax and klister); KlisterSpray Base green is a binder spray ("used
--     as the foundation for other grip sprays"); KlisterSpray Universal is a
--     grip spray.
--   * Left out: Toko's skin-ski products (Skin Tuning), not grip waxes.
--
-- Safe to run twice.

insert into public.products (
  brand_id, created_by, name, category, form,
  published_temp_min_c, published_temp_max_c, temp_min_c, temp_max_c,
  snow_types, humidity_bands, fluoro_status, layer_roles, active
)
select
  b.id, null, v.name, v.category, v.form,
  v.air_min, v.air_max, v.snow_min, v.snow_max,
  v.snow_types::text[], '{}'::public.humidity_band[], v.fluoro::public.fluoro_status,
  v.roles::text[], true
from public.brands b
cross join (values
  -- name, category, form, air min, air max, snow min, snow max, snow types, fluoro, roles
  ('Nordic GripWax yellow'::text, 'hardwax'::text, 'block'::text, -3::numeric, 3::numeric, -2::numeric, 0::numeric, '{falling,transformed,wet}'::text, 'unknown'::text, '{kick}'::text),
  ('Nordic GripWax red', 'hardwax', 'block', -10, 0, -10, -2, '{}', 'unknown', '{kick}'),
  ('Nordic GripWax blue', 'hardwax', 'block', -30, -7, -30, -7, '{}', 'fluoro_free', '{kick}'),
  ('Nordic GripWax X-Cold', 'hardwax', 'block', -30, -12, -30, -12, '{}', 'fluoro_free', '{kick}'),
  ('Nordic Klister yellow', 'klister', 'tube', -2, 10, -2, 0, '{wet}', 'fluoro_free', '{kick}'),
  ('Nordic Klister red', 'klister', 'tube', -8, 2, -8, -1, '{transformed,icy,wet}', 'fluoro_free', '{kick}'),
  ('Nordic Klister blue', 'klister', 'tube', null, null, -30, -7, '{icy}', 'fluoro_free', '{kick}'),
  ('Nordic Base Wax green', 'binder', 'block', null, null, -30, 0, '{}', 'fluoro_free', '{binder}'),
  ('Nordic Base Klister green', 'binder', 'tube', null, null, -30, 0, '{}', 'fluoro_free', '{binder}'),
  ('Nordic KlisterSpray Base green', 'binder', 'spray', -30, 10, -30, 0, '{}', 'fluoro_free', '{binder}'),
  ('Nordic KlisterSpray Universal', 'grip_spray', 'spray', -30, 10, -30, 0, '{}', 'fluoro_free', '{kick}')
) as v(name, category, form, air_min, air_max, snow_min, snow_max, snow_types, fluoro, roles)
where b.name = 'Toko' and b.created_by is null
  and not exists (
    select 1 from public.products p
    where p.brand_id = b.id and p.created_by is null and lower(p.name) = lower(v.name)
  );
