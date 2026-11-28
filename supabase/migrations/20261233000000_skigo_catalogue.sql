-- Skigo (Sweden) added to the shared catalogue (created_by null), at the
-- owner's request, so anyone can find its waxes under Add a wax.
--
-- Source: Skigo's own shop, shopen.skigo.se, read 28 November 2026 (the
-- Swedish product pages of its glide, grip and cleaning collections). Only
-- what a page prints is entered: the name, the type, the temperature range
-- in °C, the snow it names, "fluorfri", and an iron temperature where one is
-- given. No prices or shop links (the owner's rule: no prices or shops).
--
-- Decisions, as for the other brands:
--   * Skigo's pages give a "temperaturspann" without saying air or snow. It is
--     entered as an AIR range (temperature_basis 'air'), like Swix, Toko, Rex
--     and Vauhti; the snow range stays empty.
--   * "FF" in a series name is Skigo's Fluor Free (FFA Active, FFT Training,
--     FFC Competition, FFR Racing, FF Grip); those, and any page saying
--     "fluorfri" / "fluor fri", are 'fluoro_free'. A page that says neither is
--     'unknown'.
--   * Skigo's word "Fleeting" (flytande) is a liquid glide.
--   * Snow words: nysnö = falling and fresh_set; finkornig = fine_grained;
--     äldre, aggressiv or kornig snö = transformed; konstsnö = man_made;
--     isig = icy; blöt = wet. "Alla snötyper" is left empty (neutral).
--   * Layer roles are read from each page (training and motion paraffins are
--     the day's glide layer; "toppningsprodukt" is a top coat or powder;
--     FFT Graphite and GRP are base layers), so they are inferences.
--   * Ranges are stored exactly as printed, even where one looks unlike its
--     series: FFA Red prints -3 to -10 °C (the FFT and FFC Reds print +1 to
--     -5), FFC Violet Fleeting -3 to -10 (other violets -1 to -12), and the
--     FFR Grip Yellow and FFC/FFT/FFA Yellows +20 to -1.
--   * Iron temperature only where printed: CM26 and Cold Powder Booster, 160 °C.
--   * Left out: Tärnaby Special (a downhill wax), packs and bundles, and the
--     sizes of one wax (XC Glider StorPack is two waxes, Blue and Violet).
--
-- Safe to run twice: the brand and each wax are skipped if already there.

insert into public.brands (name, temperature_basis, website, created_by)
select 'Skigo', 'air', 'https://www.skigo.se', null
where not exists (select 1 from public.brands where created_by is null and lower(name) = 'skigo');

insert into public.products (
  brand_id, created_by, name, category, form,
  published_temp_min_c, published_temp_max_c, temp_min_c, temp_max_c,
  snow_types, humidity_bands, fluoro_status, layer_roles, iron_temp_c, active
)
select
  b.id, null, v.name, v.category, v.form,
  v.t_min, v.t_max, null, null,
  v.snow_types::text[], '{}'::public.humidity_band[], v.fluoro::public.fluoro_status,
  v.roles::text[], v.iron, true
from public.brands b
cross join (values
  -- name, category, form, printed min °C, printed max °C (air), snow types, fluoro, layer roles, iron °C

  -- FFA (Fluor Free Active): glide paraffins for recreational skiing
  ('FFA Yellow Glider'::text, 'hydrocarbon'::text, 'block'::text, -1::numeric, 20::numeric, '{}'::text, 'fluoro_free'::text, '{temperature}'::text, null::smallint),
  ('FFA Orange Glider', 'hydrocarbon', 'block', -5, 1, '{falling,fresh_set,transformed}', 'fluoro_free', '{temperature}', null),
  ('FFA Red Glider', 'hydrocarbon', 'block', -10, -3, '{transformed,man_made}', 'fluoro_free', '{temperature}', null),
  ('FFA Violet Glider', 'hydrocarbon', 'block', -12, -1, '{transformed}', 'fluoro_free', '{temperature}', null),
  ('FFA Blue Glider', 'hydrocarbon', 'block', -10, -3, '{}', 'fluoro_free', '{temperature}', null),
  ('FFA Green Glider', 'hydrocarbon', 'block', -20, -7, '{}', 'fluoro_free', '{temperature}', null),
  ('FFA Fleeting Violet', 'liquid_glider', 'liquid', -12, -1, '{transformed}', 'fluoro_free', '{temperature}', null),
  ('FFA Fleeting Blue', 'liquid_glider', 'liquid', -20, -5, '{}', 'fluoro_free', '{temperature}', null),

  -- FFT (Fluor Free Training)
  ('FFT Graphite Glider', 'hydrocarbon', 'block', null, null, '{}', 'fluoro_free', '{base}', null),
  ('FFT Yellow Glider', 'hydrocarbon', 'block', -1, 20, '{}', 'fluoro_free', '{temperature}', null),
  ('FFT Orange Glider', 'hydrocarbon', 'block', -5, 1, '{falling,fresh_set,transformed}', 'fluoro_free', '{temperature}', null),
  ('FFT Red Glider', 'hydrocarbon', 'block', -5, 1, '{transformed,man_made}', 'fluoro_free', '{temperature}', null),
  ('FFT Violet Glider', 'hydrocarbon', 'block', -12, -1, '{transformed}', 'fluoro_free', '{temperature}', null),
  ('FFT Blue Glider', 'hydrocarbon', 'block', -10, -3, '{}', 'fluoro_free', '{temperature}', null),
  ('FFT Green Glider', 'hydrocarbon', 'block', -20, -7, '{}', 'fluoro_free', '{temperature}', null),
  ('FFT Red Fleeting', 'liquid_glider', 'liquid', -4, 1, '{transformed,man_made}', 'fluoro_free', '{temperature}', null),
  ('FFT Violet Fleeting', 'liquid_glider', 'liquid', -12, -1, '{transformed}', 'fluoro_free', '{temperature}', null),
  ('FFT Blue Fleeting', 'liquid_glider', 'liquid', -20, -5, '{}', 'fluoro_free', '{temperature}', null),
  ('Lager 157 Eco Training', 'liquid_glider', 'liquid', -10, 10, '{}', 'fluoro_free', '{temperature}', null),

  -- FFC (Fluor Free Competition): race paraffins, on FFT Graphite
  ('FFC Yellow Glider', 'hydrocarbon', 'block', -1, 20, '{}', 'fluoro_free', '{temperature}', null),
  ('FFC Orange Glider', 'hydrocarbon', 'block', -5, 1, '{falling,fresh_set,fine_grained}', 'fluoro_free', '{temperature}', null),
  ('FFC Red Glider', 'hydrocarbon', 'block', -5, 1, '{transformed,man_made}', 'fluoro_free', '{temperature}', null),
  ('FFC Violet Glider', 'hydrocarbon', 'block', -12, -1, '{transformed}', 'fluoro_free', '{temperature}', null),
  ('FFC Blue Glider', 'hydrocarbon', 'block', -10, -3, '{}', 'fluoro_free', '{temperature}', null),
  ('FFC Green Glider', 'hydrocarbon', 'block', -20, -7, '{}', 'fluoro_free', '{temperature}', null),
  ('FFC LDQ 157 3.0 Glider', 'hydrocarbon', 'block', -20, 2, '{}', 'fluoro_free', '{temperature}', null),
  ('FFC Red Fleeting', 'liquid_glider', 'liquid', -5, 1, '{transformed,man_made}', 'fluoro_free', '{temperature}', null),
  ('FFC Violet Fleeting', 'liquid_glider', 'liquid', -10, -3, '{}', 'fluoro_free', '{temperature}', null),
  ('FFC Blue Fleeting', 'liquid_glider', 'liquid', -10, -3, '{}', 'fluoro_free', '{temperature}', null),
  ('GRP Ground Race Preparation', 'liquid_glider', 'liquid', -5, 5, '{}', 'unknown', '{base}', null),

  -- FFR (Fluor Free Racing): toppings
  ('FFR Yellow Powder', 'powder', 'powder', -1, 20, '{}', 'fluoro_free', '{powder}', null),
  ('FFR Red Powder', 'powder', 'powder', -5, 1, '{}', 'fluoro_free', '{powder}', null),
  ('FFR Blue Powder', 'powder', 'powder', -10, -1, '{}', 'fluoro_free', '{powder}', null),
  ('FFR Green Powder', 'powder', 'powder', -20, -7, '{falling,fresh_set,fine_grained}', 'fluoro_free', '{powder}', null),
  ('FFR LDQ Powder 3.0', 'powder', 'powder', -10, 5, '{}', 'fluoro_free', '{powder}', null),
  ('FFR Liquid Blue', 'liquid_glider', 'liquid', -10, -3, '{}', 'fluoro_free', '{top_coat}', null),
  ('FFR Liquid Green', 'liquid_glider', 'liquid', -20, -7, '{}', 'fluoro_free', '{top_coat}', null),
  ('CM26', 'top_coat', 'block', 3, 15, '{}', 'fluoro_free', '{top_coat}', 160),
  ('Cold Powder Booster', 'top_coat', 'liquid', -20, -8, '{}', 'unknown', '{top_coat}', 160),

  -- XC Glider (the StorPack's two waxes)
  ('XC Glider Blue', 'hydrocarbon', 'block', -15, -5, '{}', 'unknown', '{temperature}', null),
  ('XC Glider Violet', 'hydrocarbon', 'block', -10, -1, '{}', 'unknown', '{temperature}', null),

  -- Cleaning and base preparation
  ('Pro World Cup Base Cleaner', 'base_cleaner', 'liquid', null, null, '{}', 'unknown', '{cleaning}', null),
  ('Wax Remover', 'wax_remover', 'liquid', null, null, '{}', 'unknown', '{cleaning}', null),
  ('Cleaning & Saturating Paraffin', 'base_prep', 'block', null, null, '{}', 'unknown', '{cleaning,base}', null),
  ('World Cup Saturating Paraffin', 'base_prep', 'block', null, null, '{}', 'unknown', '{cleaning,base}', null),

  -- Grip: FF Grip and FFR Grip hard waxes
  ('FF Grip Zero', 'hardwax', 'block', -2, 1, '{}', 'fluoro_free', '{kick}', null),
  ('FF Grip Medium', 'hardwax', 'block', -7, -2, '{}', 'fluoro_free', '{kick}', null),
  ('FF Grip Cold', 'hardwax', 'block', -20, -7, '{}', 'fluoro_free', '{kick}', null),
  ('FFR Grip Yellow', 'hardwax', 'block', -1, 20, '{}', 'fluoro_free', '{kick}', null),
  ('FFR Grip Red', 'hardwax', 'block', -5, 1, '{}', 'fluoro_free', '{kick}', null),
  ('FFR Grip Violet', 'hardwax', 'block', -12, -1, '{falling,fresh_set,fine_grained}', 'fluoro_free', '{kick}', null),
  ('FFR Grip Blue', 'hardwax', 'block', -10, -3, '{transformed}', 'fluoro_free', '{kick}', null),

  -- Grip: XC hard waxes
  ('XC Green', 'hardwax', 'block', -20, -7, '{}', 'fluoro_free', '{kick}', null),
  ('XC Blue', 'hardwax', 'block', -10, -3, '{transformed}', 'fluoro_free', '{kick}', null),
  ('XC Violet', 'hardwax', 'block', -9, -1, '{}', 'fluoro_free', '{kick}', null),
  ('XC Red', 'hardwax', 'block', -2, 0, '{}', 'fluoro_free', '{kick}', null),
  ('XC Orange', 'hardwax', 'block', -2, 3, '{}', 'unknown', '{kick}', null),
  ('XC Yellow Finnish Version', 'hardwax', 'block', -10, -1, '{transformed}', 'unknown', '{kick}', null),
  ('WC Grip Wax', 'hardwax', 'block', null, null, '{}', 'unknown', '{kick}', null),

  -- Grip: XC klisters
  ('XC Klister Universal', 'klister', 'tube', -1, 3, '{}', 'fluoro_free', '{kick}', null),
  ('XC Klister Violet', 'klister', 'tube', -4, 3, '{transformed}', 'fluoro_free', '{kick}', null),
  ('XC Klister Red', 'klister', 'tube', 1, 5, '{transformed,wet}', 'fluoro_free', '{kick}', null),
  ('XC Klister Silver', 'klister', 'tube', 1, 5, '{}', 'fluoro_free', '{kick}', null),
  ('XC Klister Orange', 'klister', 'tube', 3, 10, '{wet}', 'fluoro_free', '{kick}', null),
  ('XC Klister Blue', 'klister', 'tube', -10, -2, '{transformed,icy}', 'fluoro_free', '{kick}', null),

  -- Grip: base waxes under grip wax and klister
  ('XC Base', 'binder', 'block', null, null, '{}', 'unknown', '{binder}', null),
  ('Extra Base Strong', 'binder', 'block', null, null, '{}', 'unknown', '{binder}', null),
  ('Base Spray', 'binder', 'spray', null, null, '{}', 'fluoro_free', '{binder}', null)
) as v(name, category, form, t_min, t_max, snow_types, fluoro, roles, iron)
where b.name = 'Skigo' and b.created_by is null
  and not exists (
    select 1 from public.products p
    where p.brand_id = b.id and p.created_by is null and lower(p.name) = lower(v.name)
  );
