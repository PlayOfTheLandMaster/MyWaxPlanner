-- Masterwax (Switzerland/Italy) added to the shared catalogue (created_by
-- null), at the owner's request, so anyone can find its waxes under Add a wax.
--
-- Source: Masterwax's own 2024/2025 catalogue (PDF, March 2024, supplied by
-- the owner; also at cdn.shopify.com/s/files/1/2247/3993/files/
-- 2025_Masterwax_Catalog.pdf). Only what it prints is entered: the name, the
-- type, the temperature range in °C, the snow it names, the fluoro content,
-- and an iron temperature where one is given. No prices or shop links.
--
-- Decisions:
--   * The catalogue's ranges are AIR temperatures (the powder pages say "Air
--     temperature from 0° to -4° C"), so temperature_basis is 'air' and the
--     snow range stays empty. The air-humidity percentages it prints (60/95%
--     and so on) are not stored: the app's humidity bands describe the snow.
--   * Master Power waxes (Ultra 8, Professional and Racing Fluorfree, 20 g)
--     are "applied in a cold way just with a rotor wool applicator", never
--     ironed, so roto_wool is true: a skier with the wool roto gets the wool
--     roto steps, and one without it gets the usual steps and the brush named
--     as missing. Names carry "Master Power" so the cold Racing line is not
--     confused with the hot Racing Fluorfree paraffins.
--   * Eco Powder: "melt with waxing iron at 120/140°", stored as 120 (a
--     printed range is stored as its lower end).
--   * Liquids: "it is possible to pass the iron to 120°" is optional, so no
--     iron temperature is stored.
--   * Fluoro: "Fluorfree"/"Eco" is 'fluoro_free', Low Fluor 'low', High Fluor
--     'high'.
--   * Racing glide paraffins "can be used alone or as base for the powder", so
--     their layer roles are base and temperature.
--   * Snow words: new / falling = falling and fresh_set; old, transformed,
--     little transformed = transformed; artificial = man_made; dirty = dirty;
--     wet = wet; frozen = icy. "For all conditions" or no snow named = empty.
--   * Left out: kits, tools, the engine, wear, skis and roller skis.
--
-- Safe to run twice: the brand and each wax are skipped if already there.

insert into public.brands (name, temperature_basis, website, created_by)
select 'Masterwax', 'air', 'https://www.masterwax.pro', null
where not exists (select 1 from public.brands where created_by is null and lower(name) = 'masterwax');

insert into public.products (
  brand_id, created_by, name, category, form,
  published_temp_min_c, published_temp_max_c, temp_min_c, temp_max_c,
  snow_types, humidity_bands, fluoro_status, layer_roles, iron_temp_c, roto_wool, active
)
select
  b.id, null, v.name, v.category, v.form,
  v.t_min, v.t_max, null, null,
  v.snow_types::text[], '{}'::public.humidity_band[], v.fluoro::public.fluoro_status,
  v.roles::text[], v.iron, v.roto, true
from public.brands b
cross join (values
  ('Master Power Ultra 8 Wet'::text, 'hydrocarbon'::text, 'block'::text, -3::numeric, 0::numeric, '{transformed,wet,dirty}'::text, 'fluoro_free'::text, '{temperature}'::text, null::smallint, true),
  ('Master Power Ultra 8 Medium', 'hydrocarbon', 'block', -10, -4, '{transformed}', 'fluoro_free', '{temperature}', null, true),
  ('Master Power Ultra 8 Cold', 'hydrocarbon', 'block', -14, -7, '{}', 'fluoro_free', '{temperature}', null, true),
  ('Master Power Ultra 8 Cold Dark', 'hydrocarbon', 'block', -14, -7, '{falling,fresh_set,dirty}', 'fluoro_free', '{temperature}', null, true),
  ('Master Power Professional Wet', 'hydrocarbon', 'block', -3, 0, '{falling,fresh_set}', 'fluoro_free', '{temperature}', null, true),
  ('Master Power Professional Medium', 'hydrocarbon', 'block', -10, -4, '{}', 'fluoro_free', '{temperature}', null, true),
  ('Master Power Professional Cold', 'hydrocarbon', 'block', -14, -7, '{}', 'fluoro_free', '{temperature}', null, true),
  ('Master Power Professional Cold Dark', 'hydrocarbon', 'block', -14, -7, '{falling,fresh_set,dirty}', 'fluoro_free', '{temperature}', null, true),
  ('Master Power Racing Wet', 'hydrocarbon', 'block', -3, 0, '{transformed,wet,dirty}', 'fluoro_free', '{temperature}', null, true),
  ('Master Power Racing New Snow', 'hydrocarbon', 'block', -5, 0, '{falling,fresh_set}', 'fluoro_free', '{temperature}', null, true),
  ('Master Power Racing Transformed', 'hydrocarbon', 'block', -5, 0, '{transformed,man_made}', 'fluoro_free', '{temperature}', null, true),
  ('Master Power Racing Medium', 'hydrocarbon', 'block', -10, -4, '{}', 'fluoro_free', '{temperature}', null, true),
  ('Master Power Racing Cold', 'hydrocarbon', 'block', -14, -7, '{}', 'fluoro_free', '{temperature}', null, true),
  ('Master Power Racing Extreme Cold', 'hydrocarbon', 'block', -25, -15, '{}', 'fluoro_free', '{temperature}', null, true),
  ('Eco Powder Wet', 'powder', 'powder', -4, 0, '{falling,fresh_set,wet}', 'fluoro_free', '{powder}', 120, false),
  ('Eco Powder Wet Dark', 'powder', 'powder', -4, 0, '{transformed,wet,dirty,icy}', 'fluoro_free', '{powder}', 120, false),
  ('Eco Powder Medium', 'powder', 'powder', -10, -4, '{falling,fresh_set,transformed}', 'fluoro_free', '{powder}', 120, false),
  ('Eco Powder Cold', 'powder', 'powder', -18, -7, '{falling,fresh_set}', 'fluoro_free', '{powder}', 120, false),
  ('Eco Powder Cold Dark', 'powder', 'powder', -18, -7, '{dirty}', 'fluoro_free', '{powder}', 120, false),
  ('Liquid Fluorfree Wet', 'liquid_glider', 'liquid', -3, 0, '{falling,fresh_set,wet}', 'fluoro_free', '{temperature}', null, false),
  ('Liquid Fluorfree Medium', 'liquid_glider', 'liquid', -9, -3, '{falling,fresh_set}', 'fluoro_free', '{temperature}', null, false),
  ('Liquid Fluorfree Cold', 'liquid_glider', 'liquid', -20, -8, '{}', 'fluoro_free', '{temperature}', null, false),
  ('Liquid Low Fluor Medium', 'liquid_glider', 'liquid', -10, -4, '{falling,fresh_set}', 'low', '{temperature}', null, false),
  ('Liquid Low Fluor Cold', 'liquid_glider', 'liquid', -20, -8, '{}', 'low', '{temperature}', null, false),
  ('Liquid High Fluor Wet', 'liquid_glider', 'liquid', -3, 0, '{falling,fresh_set,wet}', 'high', '{temperature}', null, false),
  ('Liquid High Fluor Medium', 'liquid_glider', 'liquid', -10, -4, '{falling,fresh_set}', 'high', '{temperature}', null, false),
  ('Racing High Fluor Wet', 'hydrocarbon', 'block', -3, 0, '{transformed,wet,dirty}', 'high', '{base,temperature}', null, false),
  ('Racing High Fluor Wet Dark', 'hydrocarbon', 'block', -3, 0, '{transformed,wet,dirty}', 'high', '{base,temperature}', null, false),
  ('Racing High Fluor New Snow', 'hydrocarbon', 'block', -5, 0, '{falling,fresh_set}', 'high', '{base,temperature}', null, false),
  ('Racing High Fluor Transformed', 'hydrocarbon', 'block', -5, 0, '{transformed,man_made}', 'high', '{base,temperature}', null, false),
  ('Racing High Fluor Medium', 'hydrocarbon', 'block', -10, -4, '{}', 'high', '{base,temperature}', null, false),
  ('Racing High Fluor Cold', 'hydrocarbon', 'block', -14, -7, '{}', 'high', '{base,temperature}', null, false),
  ('Racing High Fluor Extreme Cold', 'hydrocarbon', 'block', -25, -15, '{}', 'high', '{base,temperature}', null, false),
  ('Racing Low Fluor Transformed', 'hydrocarbon', 'block', -5, 0, '{transformed,man_made}', 'low', '{base,temperature}', null, false),
  ('Racing Low Fluor Medium', 'hydrocarbon', 'block', -10, -4, '{}', 'low', '{base,temperature}', null, false),
  ('Racing Low Fluor Cold', 'hydrocarbon', 'block', -14, -7, '{}', 'low', '{base,temperature}', null, false),
  ('Racing Low Fluor Extreme Cold', 'hydrocarbon', 'block', -25, -15, '{}', 'low', '{base,temperature}', null, false),
  ('Racing Fluorfree Transformed', 'hydrocarbon', 'block', -5, 0, '{transformed,man_made}', 'fluoro_free', '{base,temperature}', null, false),
  ('Racing Fluorfree Medium', 'hydrocarbon', 'block', -10, -4, '{}', 'fluoro_free', '{base,temperature}', null, false),
  ('Racing Fluorfree Cold', 'hydrocarbon', 'block', -14, -7, '{}', 'fluoro_free', '{base,temperature}', null, false),
  ('Racing Fluorfree Extreme Cold', 'hydrocarbon', 'block', -25, -15, '{}', 'fluoro_free', '{base,temperature}', null, false),
  ('Pulisky Liquid', 'base_cleaner', 'liquid', null, null, '{}', 'unknown', '{cleaning}', null, false)
) as v(name, category, form, t_min, t_max, snow_types, fluoro, roles, iron, roto)
where b.name = 'Masterwax' and b.created_by is null
  and not exists (
    select 1 from public.products p
    where p.brand_id = b.id and p.created_by is null and lower(p.name) = lower(v.name)
  );
