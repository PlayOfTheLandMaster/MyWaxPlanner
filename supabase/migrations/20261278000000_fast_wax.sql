-- Fast Wax, from its own shop (skifastwax.com, products.json read 12
-- December 2026). The owner added all 17 (12 December 2026): the
-- stickers are not wax.
--
-- Ranges: Fast Wax prints °F ("Temperature Range: 30° to 50° F"; the HS
-- bars' "Peak Range"), converted here to °C at one decimal. It does not
-- say air or snow, so the brand is 'air', as for the other American makers.
-- Iron: the HS bars print it in °F ("Iron Temperature 257° F" = 125 °C,
-- 266 = 130, 275 = 135, 284 = 140). The Thunderbolt lines, Universal and
-- Base Prep print none.
-- Fluoro: every wax says "Non-Fluorinated" or "pure paraffin ... no
-- fluorocarbons". Thunderbolt and Thunderbolt Plus carry additives
-- ("ceramic additive technology", "two highly engineered, non-fluorinated
-- additives"), so they are synthetic; HS and Universal are "Pure Paraffin".
-- Snow types, only where named: Thunderbolt (Plus) 40 "warm, wet, and
-- moisture-rich snow" -> wet; HS 40 "fresh fallen new snow" -> falling,
-- fresh_set; Universal "a great ski wax for all types of snow" -> all
-- eight. "Cold, dry, and windblown", "cold abrasive" and "moderate and
-- moist" describe temperature, not a type.
-- Nordic: the HS pages say "Ideal on skis, on snowboards and on Nordic
-- skis"; nothing is sold as alpine-only.
-- The HS waxes are sold as 500 g "Shop Bar"s; the names leave that out.
-- Steps, as printed: HS and Universal "a hard wax that you will need to
-- iron in. Then, let it cool to room temperature and scrape it off."; Base
-- Prep "Iron it in, let it cool and scrape it off."; Eco Orange "For quick
-- wipe downs, splash some on a clean rag and run it down your skis ... For
-- big jobs apply directly to the ski base and let it sit for 5-10 minutes."

insert into public.brands (name, temperature_basis, website, created_by)
select 'Fast Wax', 'air', 'https://skifastwax.com', null
where not exists (select 1 from public.brands where created_by is null and lower(name) = lower('Fast Wax'));

with w(n, c, f, lo, hi, t, x, i, steps) as (values
  ('Thunderbolt Plus 40', 'synthetic', 'block', -1.1, 10.0, array['wet'], 'fluoro_free', null::smallint, null),
  ('Thunderbolt Plus 30', 'synthetic', 'block', -6.7, 4.4, '{}'::text[], 'fluoro_free', null, null),
  ('Thunderbolt Plus 20', 'synthetic', 'block', -12.2, -1.1, '{}', 'fluoro_free', null, null),
  ('Thunderbolt Plus 10', 'synthetic', 'block', -17.8, -6.7, '{}', 'fluoro_free', null, null),
  ('Thunderbolt 40', 'synthetic', 'block', -1.1, 10.0, array['wet'], 'fluoro_free', null, null),
  ('Thunderbolt 30', 'synthetic', 'block', -6.7, 4.4, '{}', 'fluoro_free', null, null),
  ('Thunderbolt 20', 'synthetic', 'block', -12.2, -1.1, '{}', 'fluoro_free', null, null),
  ('Thunderbolt 10', 'synthetic', 'block', -17.8, -6.7, '{}', 'fluoro_free', null, null),
  ('Thunderbolt 0', 'synthetic', 'block', -28.9, -12.2, '{}', 'fluoro_free', null, null),
  ('HS 40', 'hydrocarbon', 'block', -1.1, 4.4, array['falling','fresh_set'], 'fluoro_free', 125,
   'Iron it in. Let it cool to room temperature and scrape it off.'),
  ('HS 30', 'hydrocarbon', 'block', -4.4, 1.1, '{}', 'fluoro_free', 130,
   'Iron it in. Let it cool to room temperature and scrape it off.'),
  ('HS 20', 'hydrocarbon', 'block', -11.1, -2.2, '{}', 'fluoro_free', 135,
   'Iron it in. Let it cool to room temperature and scrape it off.'),
  ('HS 10', 'hydrocarbon', 'block', -23.3, -9.4, '{}', 'fluoro_free', 140,
   'Iron it in. Let it cool to room temperature and scrape it off.'),
  ('HS 0', 'hydrocarbon', 'block', -34.4, -13.3, '{}', 'fluoro_free', 140,
   'Iron it in. Let it cool to room temperature and scrape it off.'),
  ('Universal', 'hydrocarbon', 'block', null, null,
   array['falling','fresh_set','fine_grained','transformed','icy','wet','dirty','man_made'], 'fluoro_free', null,
   'Iron it in. Let it cool to room temperature and scrape it off.'),
  ('Base Prep', 'base_prep', 'block', null, null, '{}', 'fluoro_free', null,
   'Iron it in, let it cool and scrape it off.'),
  ('Eco Orange', 'base_cleaner', 'liquid', null, null, '{}', 'not_applicable', null,
   'For a quick wipe, splash some on a clean rag and run it down the skis to pull the dirt out of the wax. For a big job, put it straight on the base and let it sit for 5 to 10 minutes.')
)
insert into public.products (
  brand_id, created_by, name, category, form,
  published_temp_min_c, published_temp_max_c,
  snow_types, humidity_bands, fluoro_status, layer_roles, iron_temp_c, roto_wool, active, maker_steps
)
select
  b.id, null, w.n, w.c, w.f, w.lo, w.hi,
  w.t, '{}'::public.humidity_band[], w.x::public.fluoro_status,
  array[case w.c when 'base_prep' then 'base' when 'base_cleaner' then 'cleaning' else 'temperature' end],
  w.i, false, true, w.steps
from w
join public.brands b on b.created_by is null and lower(b.name) = 'fast wax'
where not exists (
  select 1 from public.products p where p.brand_id = b.id and p.created_by is null and lower(p.name) = lower(w.n)
);
