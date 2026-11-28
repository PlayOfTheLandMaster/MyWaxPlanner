-- Five Vauhti liquid glide waxes added to the shared catalogue (created_by
-- null), at the owner's request, so anyone can find them under Add a wax.
--
-- Source: the owner's photographs of the bottles (November 2026). Only what
-- the label prints is entered: name, liquid glide, the range in °C and the
-- fluorocarbon status. Vauhti's site (checked the same day) lists GW Polar
-- as "Pace GW Polar -5/-25 80ml" and has no page for the other four: the
-- fluorinated LF and HF waxes are no longer sold, and Pure UP Cold and Pure
-- Race Cold Old Snow are newer than its pages (its older UP Cold Liquid is
-- -2/-15; this bottle prints -2/-20).
--
-- As for every Vauhti wax since 20261128000000, the printed range is an AIR
-- temperature: published_temp_* holds it and the snow range stays empty, so
-- these can be found and added to a box but are not recommended until
-- someone supplies a snow range.
--
-- Inferences, from the label words and how the earlier Vauhti rows were
-- entered:
--   * Layer roles: UP and Pace GW are training and base-preparation waxes,
--     like UP Polar Liquid ('base'); LF, HF and Pure Race are race glide
--     ('temperature'), like the RACE liquids.
--   * Snow types: only Pure Race Cold says "Old snow", entered as the
--     transformed, man-made and icy snow the app calls old snow. The others
--     name no snow, which the engine treats as neutral.
--   * LF ("Low Fluor", "Fluorinated") is 'low'; HF ("High Fluorocarbon") is
--     'high'; "Fluorocarbon free" is 'fluoro_free'.
--   * Iron temperature empty: liquids are not ironed.
--
-- Safe to run twice: a wax already in the shared catalogue is skipped.

insert into public.products (
  brand_id, created_by, name, category, form,
  published_temp_min_c, published_temp_max_c, temp_min_c, temp_max_c,
  snow_types, humidity_bands, fluoro_status, layer_roles, iron_temp_c, active
)
select
  b.id, null, v.name, 'liquid_glider', 'liquid',
  v.t_min, v.t_max, null, null,
  v.snow_types, '{}'::public.humidity_band[], v.fluoro::public.fluoro_status,
  v.roles, null, true
from public.brands b
cross join (values
  -- name, min °C, max °C (as printed, air), snow types, fluoro, layer roles
  ('LF Polar Liquid',                 -20::numeric, -2::numeric, '{}'::text[],                      'low',         '{temperature}'::text[]),
  ('Pace GW Polar Liquid',            -25,          -5,          '{}',                              'fluoro_free', '{base}'),
  ('PURE UP Cold Liquid',             -20,          -2,          '{}',                              'fluoro_free', '{base}'),
  ('PURE RACE Cold Old Snow Liquid',  -20,          -2,          '{transformed,man_made,icy}',      'fluoro_free', '{temperature}'),
  ('HF Mid Quick Glide',              -8,           5,           '{}',                              'high',        '{temperature}')
) as v(name, t_min, t_max, snow_types, fluoro, roles)
where b.name = 'Vauhti' and b.created_by is null
  and not exists (
    select 1 from public.products p
    where p.brand_id = b.id and p.created_by is null and lower(p.name) = lower(v.name)
  );
