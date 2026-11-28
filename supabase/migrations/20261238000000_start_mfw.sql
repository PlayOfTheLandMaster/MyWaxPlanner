-- Start (Startex Oy, Hollola, Finland) added to the shared brands, with its
-- MFW molybdenum-fluor grip line, at the owner's request (the owner has an MFW
-- grip wax).
--
-- Source: Start's own "Waxing guide for XC skiing" (startskiwax.com, PDF,
-- undated), read 28 November 2026:
--   MFW kick waxes: Yellow +3...-1 °C, Purple +2...-1, Red 0...-3,
--   Blue -3...-10, "for new and old snow" above 55 % humidity.
--   MFW klisters: Yellow +10...+1 °C, Red +1...-5.
-- The guide does not say air or snow; startskiwax.com filters its waxes by
-- air temperature and humidity, so Start is an air brand, like the others.
--
--   * "Molybdenum fluor" with no level is stored as 'low' (as Swix VR40);
--     race plans never use either. Start has since gone fluoro-free; MFW is
--     here for skiers who still own it.
--   * Above 55 % humidity = the mid and wet bands (dry is under 50 %).
--   * The guide's third MFW klister, "BM white (+10...-10 °C)", is a Black
--     Magic product listed with them; left out until a label shows its name.
--   * Start's other grip lines (Synthetic, Tar, Universal, RF, the R-Series)
--     are not added here.
--
-- Safe to run twice.

insert into public.brands (name, temperature_basis, website, created_by)
select 'Start', 'air', 'https://www.startskiwax.com', null
where not exists (select 1 from public.brands where created_by is null and lower(name) = 'start');

insert into public.products (
  brand_id, created_by, name, category, form,
  published_temp_min_c, published_temp_max_c,
  snow_types, humidity_bands, fluoro_status, layer_roles, active
)
select b.id, null, v.name, v.category, v.form, v.t_min, v.t_max,
  '{}'::text[], '{mid,wet}'::public.humidity_band[], 'low'::public.fluoro_status, '{kick}'::text[], true
from public.brands b
cross join (values
  ('MFW Yellow'::text, 'hardwax'::text, 'block'::text, -1::numeric, 3::numeric),
  ('MFW Purple', 'hardwax', 'block', -1, 2),
  ('MFW Red', 'hardwax', 'block', -3, 0),
  ('MFW Blue', 'hardwax', 'block', -10, -3),
  ('MFW Klister Yellow', 'klister', 'tube', 1, 10),
  ('MFW Klister Red', 'klister', 'tube', -5, 1)
) as v(name, category, form, t_min, t_max)
where b.name = 'Start' and b.created_by is null
  and not exists (
    select 1 from public.products p
    where p.brand_id = b.id and p.created_by is null and lower(p.name) = lower(v.name)
  );
