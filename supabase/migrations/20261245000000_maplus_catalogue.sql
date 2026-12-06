-- Maplus (Italy, maplus.it) added to the shared catalogue (created_by null),
-- at the owner's request, so anyone can find its waxes under Add a wax.
--
-- Source: Maplus's own site, www.maplus.it, read 6 December 2026: each
-- product page's "Dettagli tecnici" (technical details) box, and its
-- description where the box is missing. Only what a page prints is entered:
-- the name, the type, the temperature range in °C, the snow it names, the
-- iron temperature and "100% fluor-free". No prices or shop links.
--
-- Decisions:
--   * Maplus prints two kinds of range. Its glide waxes, bases and the skin
--     spray say TEMPERATURA NEVE (snow temperature);
--     its Gripwax klisters and sticks say TEMPERATURA ARIA (air). The brand is
--     'air', like every other brand, so a grip wax's air range goes in
--     published_temp_* and a glide wax's snow range goes in temp_* (the snow
--     range) with published_temp_* left empty. Each wax is then judged on the
--     kind of range its maker printed (temperatureBasis in the engine).
--   * Ranges are stored as printed, colder end first. Two look like slips and
--     get no range: Xcelerate Pro Liquid Med prints "6° / -12 °C" between Cold
--     (-12 / -22) and Hot (0 / -5), and XSoft Base prints "-2° / 10 °C" for a
--     wax the page describes as a storage and saturation wax.
--   * No range is printed for the GM Block lines, GM Boost Solid, Speed 1 and
--     2, Xcelerate Pro 1 to 4, Clean, Clean Spray and Gripwax Orange S10
--     ("any": a base under the other sticks).
--   * Iron temperature: the "Applicazione" figure. Yellow prints 110/120 °C,
--     stored as its lower end. Xcelerate Pro Powder "needs no iron": none.
--   * GM Block Professional and Performance go on with a merino wool roller,
--     no iron (6 to 9 passes, then a clean wool roller), so roto_wool is true.
--   * GM Boost and Xcelerate Pro Liquid are "acceleratori" (accelerators):
--     top coats. GM Base Gel is a gel race wax: paste glide.
--   * Fluoro: 'fluoro_free' where the page says "100% fluor-free" (or
--     FluorFree, no-fluoro); everything else 'unknown'.
--   * Snow words: nuova e cadente (new and falling) = falling and fresh_set;
--     trasformata, grossa (transformed, coarse) = transformed; dura,
--     ghiacciata (hard, icy) = icy; fine = fine_grained; bagnata, umida (wet)
--     = wet. "All snow" or "all conditions" = empty.
--   * Left out: shop and rental sizes (Universal Liquid Paraffin 1 l, the
--     Universal Hot and Cold granules 1 to 20 kg), the fluorinated paraffins
--     (Yellow Fluoro, Red Fluoro), Anti Ice spray (no fitting type), kits,
--     display boxes, tools, clothing and the bike and textile lines.
--
-- Safe to run twice: the brand and each wax are skipped if already there.

insert into public.brands (name, temperature_basis, website, created_by)
select 'Maplus', 'air', 'https://www.maplus.it', null
where not exists (select 1 from public.brands where created_by is null and lower(name) = 'maplus');

insert into public.products (
  brand_id, created_by, name, category, form,
  published_temp_min_c, published_temp_max_c, temp_min_c, temp_max_c,
  snow_types, humidity_bands, fluoro_status, layer_roles, iron_temp_c, roto_wool, active
)
select
  b.id, null, v.name, v.category, v.form,
  v.air_min, v.air_max, v.snow_min, v.snow_max,
  v.snow_types::text[], '{}'::public.humidity_band[], v.fluoro::public.fluoro_status,
  v.roles::text[], v.iron, v.roto, true
from public.brands b
cross join (values
  ('GM Solid Cold'::text, 'hydrocarbon'::text, 'block'::text, null::numeric, null::numeric, -22::numeric, -8::numeric, '{}'::text, 'fluoro_free'::text, '{temperature}'::text, 150::smallint, false),
  ('GM Base Gel Cold', 'paste_glider', 'gel', null, null, -22, -8, '{}', 'fluoro_free', '{temperature}', null, false),
  ('GM Powder Cold', 'powder', 'powder', null, null, -22, -8, '{}', 'fluoro_free', '{powder}', 160, false),
  ('GM Boost Cold', 'top_coat', 'liquid', null, null, -22, -8, '{}', 'fluoro_free', '{top_coat}', null, false),
  ('GM Boost Solid Cold', 'top_coat', 'block', null, null, null, null, '{}', 'fluoro_free', '{top_coat}', null, false),
  ('GM Block Racing Base Cold', 'hydrocarbon', 'block', null, null, null, null, '{}', 'fluoro_free', '{base}', null, false),
  ('GM Block Professional Cold', 'hydrocarbon', 'block', null, null, null, null, '{}', 'fluoro_free', '{temperature}', null, true),
  ('GM Block Performance Cold', 'hydrocarbon', 'block', null, null, null, null, '{}', 'fluoro_free', '{temperature}', null, true),
  ('Xcelerate Pro Powder Cold', 'powder', 'powder', null, null, -22, -8, '{}', 'fluoro_free', '{powder}', null, false),
  ('Xcelerate Pro Liquid Cold', 'top_coat', 'liquid', null, null, -22, -12, '{}', 'fluoro_free', '{top_coat}', null, false),
  ('BP10 Liquid Cold', 'liquid_glider', 'liquid', null, null, -22, -8, '{}', 'fluoro_free', '{temperature}', null, false),
  ('GM Solid Med', 'hydrocarbon', 'block', null, null, -9, -2, '{}', 'fluoro_free', '{temperature}', 130, false),
  ('GM Base Gel Med', 'paste_glider', 'gel', null, null, -9, -2, '{}', 'fluoro_free', '{temperature}', null, false),
  ('GM Powder Med', 'powder', 'powder', null, null, -9, -2, '{}', 'fluoro_free', '{powder}', 160, false),
  ('GM Boost Med', 'top_coat', 'liquid', null, null, -9, -2, '{}', 'fluoro_free', '{top_coat}', null, false),
  ('GM Boost Solid Med', 'top_coat', 'block', null, null, null, null, '{}', 'fluoro_free', '{top_coat}', null, false),
  ('GM Block Racing Base Med', 'hydrocarbon', 'block', null, null, null, null, '{}', 'fluoro_free', '{base}', null, false),
  ('GM Block Professional Med', 'hydrocarbon', 'block', null, null, null, null, '{}', 'fluoro_free', '{temperature}', null, true),
  ('GM Block Performance Med', 'hydrocarbon', 'block', null, null, null, null, '{}', 'fluoro_free', '{temperature}', null, true),
  ('Xcelerate Pro Powder Med', 'powder', 'powder', null, null, -9, -2, '{}', 'fluoro_free', '{powder}', null, false),
  ('Xcelerate Pro Liquid Med', 'top_coat', 'liquid', null, null, null, null, '{}', 'fluoro_free', '{top_coat}', null, false),
  ('BP10 Liquid Med', 'liquid_glider', 'liquid', null, null, -9, -2, '{}', 'fluoro_free', '{temperature}', null, false),
  ('GM Solid Hot', 'hydrocarbon', 'block', null, null, -3, 0, '{}', 'fluoro_free', '{temperature}', 140, false),
  ('GM Base Gel Hot', 'paste_glider', 'gel', null, null, -3, 0, '{}', 'fluoro_free', '{temperature}', null, false),
  ('GM Powder Hot', 'powder', 'powder', null, null, -3, 0, '{}', 'fluoro_free', '{powder}', 160, false),
  ('GM Boost Hot', 'top_coat', 'liquid', null, null, -3, 0, '{}', 'fluoro_free', '{top_coat}', null, false),
  ('GM Boost Solid Hot', 'top_coat', 'block', null, null, null, null, '{}', 'fluoro_free', '{top_coat}', null, false),
  ('GM Block Racing Base Hot', 'hydrocarbon', 'block', null, null, null, null, '{}', 'fluoro_free', '{base}', null, false),
  ('GM Block Professional Hot', 'hydrocarbon', 'block', null, null, null, null, '{}', 'fluoro_free', '{temperature}', null, true),
  ('GM Block Performance Hot', 'hydrocarbon', 'block', null, null, null, null, '{}', 'fluoro_free', '{temperature}', null, true),
  ('Xcelerate Pro Powder Hot', 'powder', 'powder', null, null, -3, 0, '{}', 'fluoro_free', '{powder}', null, false),
  ('Xcelerate Pro Liquid Hot', 'top_coat', 'liquid', null, null, -5, 0, '{}', 'fluoro_free', '{top_coat}', null, false),
  ('BP10 Liquid Hot', 'liquid_glider', 'liquid', null, null, -3, 0, '{}', 'fluoro_free', '{temperature}', null, false),
  ('BP10 Solid Violet', 'hydrocarbon', 'block', null, null, -22, -8, '{}', 'fluoro_free', '{temperature}', 145, false),
  ('BP10 Solid Red', 'hydrocarbon', 'block', null, null, -9, -2, '{}', 'fluoro_free', '{temperature}', 140, false),
  ('BP10 Solid Yellow', 'hydrocarbon', 'block', null, null, -3, 0, '{}', 'fluoro_free', '{temperature}', 130, false),
  ('Xcelerate Pro 1', 'hydrocarbon', 'block', null, null, null, null, '{}', 'fluoro_free', '{temperature}', null, false),
  ('Xcelerate Pro 2', 'hydrocarbon', 'block', null, null, null, null, '{}', 'fluoro_free', '{temperature}', null, false),
  ('Xcelerate Pro 3', 'hydrocarbon', 'block', null, null, null, null, '{}', 'fluoro_free', '{temperature}', null, false),
  ('Xcelerate Pro 4', 'hydrocarbon', 'block', null, null, null, null, '{}', 'fluoro_free', '{temperature}', null, false),
  ('Speed 1', 'hydrocarbon', 'block', null, null, null, null, '{wet,fresh_set,transformed}', 'fluoro_free', '{temperature}', null, false),
  ('Speed 2', 'hydrocarbon', 'block', null, null, null, null, '{wet,fresh_set,transformed}', 'fluoro_free', '{temperature}', null, false),
  ('Arctic Base', 'hydrocarbon', 'block', null, null, -30, -10, '{}', 'fluoro_free', '{base}', 160, false),
  ('Med Base', 'hydrocarbon', 'block', null, null, -10, -5, '{}', 'fluoro_free', '{base}', 140, false),
  ('Soft Base', 'hydrocarbon', 'block', null, null, -5, 0, '{}', 'fluoro_free', '{base}', 130, false),
  ('XSoft Base', 'base_prep', 'block', null, null, null, null, '{}', 'fluoro_free', '{base}', 120, false),
  ('Arctic Base Liquid', 'liquid_glider', 'liquid', null, null, -20, -10, '{}', 'fluoro_free', '{base}', null, false),
  ('Soft Base Liquid', 'liquid_glider', 'liquid', null, null, -10, 0, '{}', 'fluoro_free', '{base}', null, false),
  ('Arctic Base Powder Additive', 'powder', 'powder', null, null, -30, -10, '{}', 'unknown', '{powder}', 160, false),
  ('Universal Cream', 'paste_glider', 'paste', null, null, -15, 0, '{}', 'fluoro_free', '{temperature}', null, false),
  ('Universal Tour Liquid', 'liquid_glider', 'liquid', null, null, -15, 0, '{}', 'fluoro_free', '{temperature}', null, false),
  ('Yellow', 'hydrocarbon', 'block', null, null, -5, 0, '{}', 'unknown', '{temperature}', 110, false),
  ('Universal Skin Spray', 'skin_care', 'spray', null, null, -15, 0, '{}', 'unknown', '{skin_care}', null, false),
  ('Clean', 'base_cleaner', 'liquid', null, null, null, null, '{}', 'unknown', '{cleaning}', null, false),
  ('Clean Spray', 'base_cleaner', 'spray', null, null, null, null, '{}', 'unknown', '{cleaning}', null, false),
  ('Gripwax Universal K15', 'klister', 'tube', -5, 5, null, null, '{transformed,icy,fine_grained,wet}', 'fluoro_free', '{kick}', null, false),
  ('Gripwax Silver K14', 'klister', 'tube', 0, 5, null, null, '{}', 'fluoro_free', '{kick}', null, false),
  ('Gripwax Red K13', 'klister', 'tube', -1, 4, null, null, '{icy,transformed,wet}', 'fluoro_free', '{kick}', null, false),
  ('Gripwax Violet K12', 'klister', 'tube', -3, 3, null, null, '{wet}', 'fluoro_free', '{kick}', null, false),
  ('Gripwax Blue K11', 'klister', 'tube', -4, 0, null, null, '{transformed,fine_grained}', 'fluoro_free', '{kick}', null, false),
  ('Gripwax Green K10', 'klister', 'tube', -7, -1, null, null, '{transformed,icy}', 'fluoro_free', '{binder,kick}', null, false),
  ('Gripwax Red S16', 'hardwax', 'block', 0, 4, null, null, '{}', 'fluoro_free', '{kick}', null, false),
  ('Gripwax Light Violet S15', 'hardwax', 'block', -2, 1, null, null, '{}', 'fluoro_free', '{kick}', null, false),
  ('Gripwax Dark Violet S14', 'hardwax', 'block', -3, -1, null, null, '{falling,fresh_set}', 'fluoro_free', '{kick}', null, false),
  ('Gripwax Light Blue S13', 'hardwax', 'block', -5, -3, null, null, '{transformed}', 'fluoro_free', '{kick}', null, false),
  ('Gripwax Dark Blue S12', 'hardwax', 'block', -10, -6, null, null, '{falling,fresh_set}', 'fluoro_free', '{kick}', null, false),
  ('Gripwax Green S11', 'hardwax', 'block', -16, -8, null, null, '{transformed,icy}', 'fluoro_free', '{kick}', null, false),
  ('Gripwax Orange S10', 'binder', 'block', null, null, null, null, '{}', 'fluoro_free', '{binder}', null, false)
) as v(name, category, form, air_min, air_max, snow_min, snow_max, snow_types, fluoro, roles, iron, roto)
where b.created_by is null and lower(b.name) = 'maplus'
  and not exists (
    select 1 from public.products p
    where p.brand_id = b.id and p.created_by is null and lower(p.name) = lower(v.name)
  );
