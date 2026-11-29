-- Star (Italy, starskiwax.com) added to the shared catalogue (created_by
-- null), at the owner's request, so anyone can find its waxes under Add a
-- wax. Not to be confused with Start (Finland), a brand already here.
--
-- Source: Star's own site, www.starskiwax.com, read 29 November 2026 (the
-- NEXT racing line, paraffins, quick waxes, Nordic kick waxes and cleaners
-- pages). Only what a page prints is entered: the name, the type, the
-- temperature range in °C, the snow it names and "fluor free". No prices or
-- shop links.
--
-- Decisions:
--   * The pages give a range without saying air or snow; it is entered as an
--     AIR range (temperature_basis 'air'), like the other brands.
--   * Fluoro: 'fluoro_free' only where the page says so (NEXT Sponge, the NF
--     lines, the "Special Products (Fluor Free)" page). Everything else is
--     'unknown'.
--   * NEXT Block waxes go on with a wool roller on a drill, never ironed, so
--     roto_wool is true.
--   * Iron temperature: none printed, so none stored.
--   * Ranges are stored as printed. Two look like slips on the site: NEXT
--     Powder Dark WARM prints -3 / -8 °C (the same as MED), and C2 prints
--     "-5 / 30°C", which cannot be right, so C2 has no range.
--   * Snow words: icy = icy; dirty = dirty; artificial = man_made;
--     transformed, old, used or coarse = transformed; grainy/sugary groomed
--     snow = fine_grained and transformed; wet = wet. None named = empty.
--   * Left out: machine and shop sizes (laboratory BLOCK, DROPS, GEL WAX),
--     kits and cases, tools, poles, candles.
--
-- Safe to run twice: the brand and each wax are skipped if already there.

insert into public.brands (name, temperature_basis, website, created_by)
select 'Star', 'air', 'https://www.starskiwax.com', null
where not exists (select 1 from public.brands where created_by is null and lower(name) = 'star');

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
  ('NEXT Powder Warm'::text, 'powder'::text, 'powder'::text, -5::numeric, 0::numeric, '{}'::text, 'unknown'::text, '{powder}'::text, null::smallint, false),
  ('NEXT Powder Med', 'powder', 'powder', -8, -3, '{}', 'unknown', '{powder}', null, false),
  ('NEXT Powder Cold', 'powder', 'powder', -12, -6, '{}', 'unknown', '{powder}', null, false),
  ('NEXT Powder Polar', 'powder', 'powder', -20, -10, '{}', 'unknown', '{powder}', null, false),
  ('NEXT Powder Dark Wet', 'powder', 'powder', -3, 0, '{wet}', 'unknown', '{powder}', null, false),
  ('NEXT Powder Dark Warm', 'powder', 'powder', -8, -3, '{icy,transformed,man_made}', 'unknown', '{powder}', null, false),
  ('NEXT Powder Dark Med', 'powder', 'powder', -8, -3, '{icy,transformed,man_made}', 'unknown', '{powder}', null, false),
  ('NEXT Powder Dark Cold', 'powder', 'powder', -12, -6, '{icy,transformed,man_made}', 'unknown', '{powder}', null, false),
  ('NEXT Block Warm', 'hydrocarbon', 'block', -5, 0, '{}', 'unknown', '{temperature}', null, true),
  ('NEXT Block Med', 'hydrocarbon', 'block', -8, -3, '{}', 'unknown', '{temperature}', null, true),
  ('NEXT Block Cold', 'hydrocarbon', 'block', -12, -6, '{}', 'unknown', '{temperature}', null, true),
  ('NEXT Block Polar', 'hydrocarbon', 'block', -20, -10, '{}', 'unknown', '{temperature}', null, true),
  ('NEXT Glide Base Wax Warm', 'hydrocarbon', 'block', -5, 0, '{}', 'unknown', '{base,temperature}', null, false),
  ('NEXT Glide Base Wax Med', 'hydrocarbon', 'block', -8, -3, '{}', 'unknown', '{base,temperature}', null, false),
  ('NEXT Glide Base Wax Cold', 'hydrocarbon', 'block', -12, -6, '{}', 'unknown', '{base,temperature}', null, false),
  ('NEXT Glide Base Wax Polar', 'hydrocarbon', 'block', -20, -10, '{}', 'unknown', '{base,temperature}', null, false),
  ('NEXT Sponge Warm', 'liquid_glider', 'liquid', -5, 0, '{}', 'fluoro_free', '{temperature}', null, false),
  ('NEXT Sponge Med', 'liquid_glider', 'liquid', -8, -3, '{}', 'fluoro_free', '{temperature}', null, false),
  ('NEXT Sponge Cold', 'liquid_glider', 'liquid', -12, -6, '{}', 'fluoro_free', '{temperature}', null, false),
  ('NEXT Sponge Polar', 'liquid_glider', 'liquid', -20, -10, '{}', 'fluoro_free', '{temperature}', null, false),
  ('NEXT Sponge Dark Wet', 'liquid_glider', 'liquid', -3, 0, '{wet}', 'unknown', '{temperature}', null, false),
  ('NEXT Sponge Dark Warm', 'liquid_glider', 'liquid', -5, 0, '{icy,dirty,man_made,transformed}', 'unknown', '{temperature}', null, false),
  ('NEXT Sponge Dark Med', 'liquid_glider', 'liquid', -8, -3, '{icy,dirty,man_made,transformed}', 'unknown', '{temperature}', null, false),
  ('NEXT Sponge Dark Cold', 'liquid_glider', 'liquid', -12, -6, '{icy,dirty,man_made,transformed}', 'unknown', '{temperature}', null, false),
  ('NEXT Wet Spray', 'liquid_glider', 'spray', null, null, '{wet}', 'unknown', '{temperature}', null, false),
  ('NEXT KC001', 'hydrocarbon', 'block', null, null, '{wet}', 'unknown', '{temperature}', null, false),
  ('NEXT Durable Liquid', 'liquid_glider', 'liquid', null, null, '{}', 'unknown', '{base}', null, false),
  ('NEXT Durable Powder', 'powder', 'powder', null, null, '{}', 'unknown', '{base,powder}', null, false),
  ('NEXT Durable Dark Powder', 'powder', 'powder', null, null, '{}', 'unknown', '{base,powder}', null, false),
  ('NEXT All Conditions Liquid', 'liquid_glider', 'liquid', null, null, '{}', 'unknown', '{temperature}', null, false),
  ('NEXT All Conditions Powder', 'powder', 'powder', null, null, '{}', 'unknown', '{powder}', null, false),
  ('NF Sponge Liquid Warm', 'liquid_glider', 'liquid', -5, 0, '{}', 'fluoro_free', '{temperature}', null, false),
  ('NF Sponge Liquid Med', 'liquid_glider', 'liquid', -8, -3, '{}', 'fluoro_free', '{temperature}', null, false),
  ('NF Sponge Liquid Cold', 'liquid_glider', 'liquid', -12, -6, '{}', 'fluoro_free', '{temperature}', null, false),
  ('NF Warm', 'hydrocarbon', 'block', -5, 0, '{}', 'fluoro_free', '{base,temperature}', null, false),
  ('NF Med', 'hydrocarbon', 'block', -8, -3, '{}', 'fluoro_free', '{base,temperature}', null, false),
  ('NF Cold', 'hydrocarbon', 'block', -12, -6, '{}', 'fluoro_free', '{base,temperature}', null, false),
  ('NF Polar', 'hydrocarbon', 'block', -20, -10, '{}', 'fluoro_free', '{base,temperature}', null, false),
  ('Uniblock Warm', 'hydrocarbon', 'block', -5, 5, '{}', 'unknown', '{base}', null, false),
  ('Uniblock Cold', 'hydrocarbon', 'block', -20, -5, '{}', 'unknown', '{base}', null, false),
  ('C1', 'powder', 'powder', -30, -5, '{}', 'fluoro_free', '{temperature}', null, false),
  ('C2', 'powder', 'powder', null, null, '{man_made}', 'fluoro_free', '{top_coat}', null, false),
  ('MAP200', 'hydrocarbon', 'block', -5, 0, '{}', 'fluoro_free', '{base}', null, false),
  ('MAP Black', 'hydrocarbon', 'block', -20, -5, '{}', 'fluoro_free', '{base}', null, false),
  ('HB200 Hot Box', 'base_prep', 'block', -15, 0, '{}', 'fluoro_free', '{cleaning,base}', null, false),
  ('BP100 Racing Base', 'base_prep', 'block', -15, 0, '{}', 'fluoro_free', '{cleaning,base}', null, false),
  ('AFU', 'hydrocarbon', 'block', null, null, '{}', 'fluoro_free', '{base,temperature}', null, false),
  ('Easy Glide SG20', 'hydrocarbon', 'block', -5, 5, '{}', 'unknown', '{temperature}', null, false),
  ('Easy Glide SG40', 'hydrocarbon', 'block', -20, -5, '{}', 'unknown', '{temperature}', null, false),
  ('Liquid Glide LG20', 'liquid_glider', 'liquid', -5, 5, '{}', 'unknown', '{temperature}', null, false),
  ('Liquid Glide LG40', 'liquid_glider', 'liquid', -20, -5, '{}', 'unknown', '{temperature}', null, false),
  ('Skin Wax Plus', 'skin_care', 'spray', -10, 5, '{}', 'unknown', '{skin_care}', null, false),
  ('Skin Wax Minus', 'skin_care', 'spray', -20, -8, '{}', 'unknown', '{skin_care}', null, false),
  ('Skin Wax Clean', 'skin_cleaner', 'spray', null, null, '{}', 'unknown', '{cleaning}', null, false),
  ('Target Base Wax', 'binder', 'block', -20, -3, '{}', 'unknown', '{binder}', null, false),
  ('Target Yellow', 'hardwax', 'block', 0, 4, '{}', 'unknown', '{kick}', null, false),
  ('Target Red', 'hardwax', 'block', -2, 2, '{}', 'unknown', '{kick}', null, false),
  ('Target Violet', 'hardwax', 'block', -6, -2, '{}', 'unknown', '{kick}', null, false),
  ('Target Blue', 'hardwax', 'block', -8, -4, '{}', 'unknown', '{kick}', null, false),
  ('Target Green', 'hardwax', 'block', -15, -6, '{}', 'unknown', '{kick}', null, false),
  ('M16', 'hardwax', 'block', -15, -1, '{transformed,man_made}', 'unknown', '{kick}', null, false),
  ('M21', 'hardwax', 'block', -5, 1, '{transformed,man_made}', 'unknown', '{kick}', null, false),
  ('M26', 'hardwax', 'block', -2, 2, '{transformed,man_made}', 'unknown', '{kick}', null, false),
  ('S15', 'hardwax', 'block', -18, -6, '{fine_grained,transformed}', 'unknown', '{kick}', null, false),
  ('S20', 'hardwax', 'block', -10, -1, '{fine_grained,transformed}', 'unknown', '{kick}', null, false),
  ('S25', 'hardwax', 'block', -4, 1, '{fine_grained,transformed}', 'unknown', '{kick}', null, false),
  ('S30', 'hardwax', 'block', -1, 3, '{fine_grained,transformed}', 'unknown', '{kick}', null, false),
  ('K1 Base', 'binder', 'tube', -15, -3, '{}', 'unknown', '{binder}', null, false),
  ('K2 Multiminus', 'klister', 'tube', -6, 0, '{transformed}', 'unknown', '{kick}', null, false),
  ('K3 Gripper', 'klister', 'tube', -2, 2, '{icy}', 'unknown', '{kick}', null, false),
  ('K4 Multiplus', 'klister', 'tube', 0, 6, '{transformed,wet}', 'unknown', '{kick}', null, false),
  ('K5 Spring', 'klister', 'tube', 0, 10, '{transformed,wet,dirty}', 'unknown', '{kick}', null, false),
  ('K6 Silver', 'klister', 'tube', 0, 10, '{wet}', 'unknown', '{kick}', null, false),
  ('Ski Cleaner', 'wax_remover', 'liquid', null, null, '{}', 'unknown', '{cleaning}', null, false),
  ('NEXT Cleaner', 'base_cleaner', 'liquid', null, null, '{}', 'unknown', '{cleaning}', null, false),
  ('Special Cleaner (Fluoro Cleaner)', 'fluoro_remover', 'liquid', null, null, '{}', 'unknown', '{cleaning}', null, false)
) as v(name, category, form, t_min, t_max, snow_types, fluoro, roles, iron, roto)
where b.name = 'Star' and b.created_by is null
  and not exists (
    select 1 from public.products p
    where p.brand_id = b.id and p.created_by is null and lower(p.name) = lower(v.name)
  );
