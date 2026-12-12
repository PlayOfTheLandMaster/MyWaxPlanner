-- Guru, from skiwax.ca's Guru collection (skiwax.ca/collections/guru,
-- products.json read 12 December 2026). Guru has no site of its own, so
-- this is the one exception to "new waxes only from the maker's own
-- print": the owner's call, 12 December 2026, for all 17.
--
-- Ranges: the shop prints each in the title ("(1C/-2C)") and the text.
-- Where the two disagree the owner chose the text: Blue-Silver Klister
-- "between 0°C and -8°C" (title 2/-6), Violet Klister "between 4°C to
-- -4°C" (title 4/-5). No word for air or snow; the brand is 'air'.
-- Snow types, from the shop's words: Yellow "fresh snow" -> falling,
-- fresh_set; Red "transforming conditions" -> transformed; Violet "fresh"
-- -> fresh_set; Blue Special "humid, fresh snow" -> falling, fresh_set;
-- Blue "fresh to transforming snow" -> fresh_set, transformed; the
-- Hallgeirs "aggressive and man-made snow", "coarse snow" -> transformed,
-- man_made; Green "best used in fresh snow" -> fresh_set; Extreme 39 "all
-- snow types" -> all eight; Extreme 39 Hard "icy snow" -> icy; Blue and
-- Blue-Silver "icy snow", "the tracks are ice" -> icy; Red and Red-Silver
-- "water running straight down the trail" -> wet. Violet Klister "snow of
-- any coarseness" is left empty.
-- Fluoro: the shop does not say, so Don't know. No maker's steps: the
-- application lines on these pages are the shop's, not Guru's.

insert into public.brands (name, temperature_basis, website, created_by)
select 'Guru', 'air', null, null
where not exists (select 1 from public.brands where created_by is null and lower(name) = lower('Guru'));

with w(n, c, f, lo, hi, t) as (values
  ('Yellow Hardwax', 'hardwax', 'block', -2.0, 1.0, array['falling','fresh_set']),
  ('Red Hardwax', 'hardwax', 'block', -4.0, 0.0, array['transformed']),
  ('Violet Hardwax', 'hardwax', 'block', -6.0, -1.0, array['fresh_set']),
  ('Blue Special Hardwax', 'hardwax', 'block', -8.0, -1.0, array['falling','fresh_set']),
  ('Blue Hardwax', 'hardwax', 'block', -10.0, -4.0, array['fresh_set','transformed']),
  ('Extreme Hallgeir Hardwax', 'hardwax', 'block', -10.0, -2.0, array['transformed','man_made']),
  ('Super Hallgeir Hardwax', 'hardwax', 'block', -15.0, -3.0, array['transformed','man_made']),
  ('Green Hardwax', 'hardwax', 'block', -20.0, -6.0, array['fresh_set']),
  ('Base Binder Hardwax', 'binder', 'block', null, null, '{}'::text[]),
  ('Extreme 39 Klister', 'klister', 'tube', -2.0, 7.0,
   array['falling','fresh_set','fine_grained','transformed','icy','wet','dirty','man_made']),
  ('Extreme 39 Hard Klister', 'klister', 'tube', -5.0, 4.0, array['icy']),
  ('Blue Klister', 'klister', 'tube', -6.0, 2.0, array['icy']),
  ('Blue-Silver Klister', 'klister', 'tube', -8.0, 0.0, array['icy']),
  ('Violet Klister', 'klister', 'tube', -4.0, 4.0, '{}'),
  ('Red Klister', 'klister', 'tube', 5.0, 15.0, array['wet']),
  ('Red-Silver Klister', 'klister', 'tube', 5.0, 15.0, array['wet']),
  ('Extreme Base Klister', 'binder', 'tube', null, null, '{}')
)
insert into public.products (
  brand_id, created_by, name, category, form,
  published_temp_min_c, published_temp_max_c,
  snow_types, humidity_bands, fluoro_status, layer_roles, iron_temp_c, roto_wool, active
)
select
  b.id, null, w.n, w.c, w.f, w.lo, w.hi,
  w.t, '{}'::public.humidity_band[], 'unknown'::public.fluoro_status,
  array[case w.c when 'binder' then 'binder' else 'kick' end],
  null, false, true
from w
join public.brands b on b.created_by is null and lower(b.name) = 'guru'
where not exists (
  select 1 from public.products p where p.brand_id = b.id and p.created_by is null and lower(p.name) = lower(w.n)
);
