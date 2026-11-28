-- HWK (Austria) added to the shared catalogue (created_by null), at the
-- owner's request, so anyone can find its waxes under Add a wax.
--
-- Source: HWK's own shop, www.skiwax.tirol/en, read 28 November 2026: the
-- product pages of its Nordic Glide Wax and Skin Wax sections, and the
-- cleaners in Nordic Tools. Only what a page prints is entered: the name, the
-- type, the temperature range in °C, the snow it names, the fluorine content
-- ("Fluorine free", "Low fluorine", "High fluorine", "100% fluorine"), and an
-- ironing temperature where one is printed ("approx. 140°C" is stored as 140).
-- No prices or shop links (the owner's rule: no prices or shops).
--
-- Decisions, as for the other brands:
--   * HWK's pages give a temperature range without saying air or snow. It is
--     entered as an AIR range (temperature_basis 'air'), like Swix, Toko, Rex,
--     Vauhti and Skigo; the snow range stays empty.
--   * Fluorine: "Fluorine free" = 'fluoro_free'; "Low fluorine" / "slightly
--     fluorinated" = 'low'; "High fluorine" and "100% fluorine" = 'high'. A
--     page that says none of these is 'unknown' (LX Basewax Warm, LFW2 NERO,
--     Highspeed Liquo Cold), even where the rest of its series is marked.
--     Race plans use only fluoro-free waxes, so HWK's fluoro waxes (HFW, LFW,
--     Highspeed, Fluorpowder VP, M-silver) are offered for recreational plans
--     only, as the engine already does for every brand.
--   * Snow words: fresh / new snow = falling and fresh_set; transformed,
--     converted, coarse-grained or firn = transformed; artificial = man_made;
--     fine = fine_grained; damp or wet = wet; over-frozen = icy; dirty = dirty.
--     A page whose tags list all four of fresh, transformed, artificial and
--     firn, or that says "all snow types", is left empty (neutral), unless its
--     description names a narrower snow (UHX Powder Warm: "damp to wet").
--   * Where a page's summary table and its own description disagree, the
--     description is used: HX Racewax Newsnow Warm is +4 to -2 °C (the table
--     says +5 to +15, the same as HX Racewax Warm) and LX Basewax Warm is +8 to
--     -2 °C (the listing says +5 to +15).
--   * The UHX Blocks are rubbed onto a rotating Merino wool roller (HWK's
--     RB6), no iron: top coats with roto_wool. The UHX Liquo sprays and the
--     Highspeed Liquos are race top coats; HWK says the UHX and Prototype
--     powders can also be the base under them, so those carry both roles.
--   * UHX Distance Base, Nordic Ultra HFW Base, Racing LF ("base wax") and the
--     Polar Extremes (hardening) are base layers; the rest are the day's glide.
--   * Highspeed Stick Warm and Middle print "No waxing iron" beside a
--     temperature, so no iron temperature is stored; Highspeed Stick Cold
--     prints "With waxing iron, 160°C".
--   * Skin waxes are skin_care (filed under Cleaners and solvents, as Swix's
--     Skin Boost). Eco Cleaner cleans skins and bases: a skin cleaner.
--   * Left out: HWK's Kick Wax section, which sells Rode klisters and hard
--     waxes (Rode is already in the catalogue); WAX UP (a set with a scraper
--     and an opener); the bundles; HX Paste (Alpine); Alpine Service Wax Soft;
--     Power Cleaning Wipes and the textile care products; tools.
--   * Two pages are both named UHX Liquo Spray Middle; they print the same
--     range and are entered once.
--
-- Safe to run twice: the brand and each wax are skipped if already there.

insert into public.brands (name, temperature_basis, website, created_by)
select 'HWK', 'air', 'https://www.skiwax.tirol', null
where not exists (select 1 from public.brands where created_by is null and lower(name) = 'hwk');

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
  -- name, category, form, printed min °C, printed max °C (air), snow types, fluoro, layer roles, iron °C, roto wool

  -- UHX: fluorine-free race line
  ('UHX Block Warm 26'::text, 'top_coat'::text, 'block'::text, -2::numeric, 10::numeric, '{fine_grained,wet}'::text, 'fluoro_free'::text, '{top_coat}'::text, null::smallint, true),
  ('UHX Block Middle 26', 'top_coat', 'block', -8, 0, '{fine_grained}', 'fluoro_free', '{top_coat}', null, true),
  ('UHX Block Middle Black', 'top_coat', 'block', -10, 0, '{fine_grained}', 'fluoro_free', '{top_coat}', null, true),
  ('UHX Block Cold 26', 'top_coat', 'block', -15, -8, '{fine_grained}', 'fluoro_free', '{top_coat}', null, true),
  ('UHX Powder Warm 26', 'powder', 'powder', 0, 15, '{wet}', 'fluoro_free', '{powder,base}', 150, false),
  ('UHX Powder Middle 26', 'powder', 'powder', -8, 2, '{}', 'fluoro_free', '{powder,base}', 140, false),
  ('UHX Powder Middle Black', 'powder', 'powder', -8, 2, '{transformed}', 'fluoro_free', '{powder,base}', 140, false),
  ('UHX Powder Cold 26', 'powder', 'powder', -25, -7, '{}', 'fluoro_free', '{powder,base}', 140, false),
  ('Prototype WM 25 Powder', 'powder', 'powder', -6, 3, '{transformed,man_made}', 'fluoro_free', '{powder,base}', 140, false),
  ('UHX Liquo Spray Warm', 'liquid_glider', 'spray', -2, 10, '{wet}', 'fluoro_free', '{top_coat}', null, false),
  ('UHX Liquo Spray Middle', 'liquid_glider', 'spray', -8, 2, '{falling,fresh_set,wet}', 'fluoro_free', '{top_coat}', null, false),
  ('UHX Liquo Spray Cold', 'liquid_glider', 'spray', -15, -5, '{transformed,man_made}', 'fluoro_free', '{top_coat}', null, false),
  ('UHX Distance Base', 'hydrocarbon', 'block', -20, 15, '{}', 'fluoro_free', '{base}', 150, false),

  -- HX: fluorine-free race and training waxes
  ('HX Racewax Warm', 'hydrocarbon', 'block', 5, 15, '{transformed,man_made,wet}', 'fluoro_free', '{temperature}', 130, false),
  ('HX Racewax Newsnow Warm', 'hydrocarbon', 'block', -2, 4, '{falling,fresh_set,wet}', 'fluoro_free', '{temperature}', 130, false),
  ('HX Racewax Middle', 'hydrocarbon', 'block', -8, -2, '{wet}', 'fluoro_free', '{temperature}', 130, false),
  ('HX Racewax Newsnow Cold', 'hydrocarbon', 'block', -15, -2, '{falling,fresh_set}', 'fluoro_free', '{temperature}', 150, false),
  ('HX Racewax Cold', 'hydrocarbon', 'block', -15, -5, '{}', 'fluoro_free', '{temperature}', 150, false),
  ('HX Hydrospray Warm', 'liquid_glider', 'spray', -2, 10, '{wet}', 'fluoro_free', '{temperature}', null, false),
  ('HX Hydrospray Middle', 'liquid_glider', 'spray', -8, 2, '{wet}', 'fluoro_free', '{temperature}', null, false),
  ('HX Hydrospray Cold', 'liquid_glider', 'spray', -15, -5, '{}', 'fluoro_free', '{temperature}', null, false),

  -- LX: training waxes
  ('LX Basewax Warm', 'hydrocarbon', 'block', -2, 8, '{wet}', 'unknown', '{temperature}', 130, false),
  ('LX Basewax Middle', 'hydrocarbon', 'block', -8, -2, '{}', 'fluoro_free', '{temperature}', 130, false),
  ('LX Basewax Cold', 'hydrocarbon', 'block', -20, -5, '{}', 'fluoro_free', '{temperature}', 140, false),
  ('LX Basespray Allround', 'liquid_glider', 'spray', -10, 10, '{}', 'fluoro_free', '{temperature}', null, false),

  -- Allround and polar paraffins
  ('Racing WAX', 'hydrocarbon', 'block', -10, 10, '{}', 'fluoro_free', '{temperature}', 140, false),
  ('A1 Allround', 'hydrocarbon', 'block', -10, 10, '{}', 'fluoro_free', '{temperature}', 140, false),
  ('Eco Allround Skiwax', 'hydrocarbon', 'block', -10, 10, '{}', 'fluoro_free', '{temperature}', 130, false),
  ('Sp7 Polar', 'hydrocarbon', 'block', -30, -8, '{}', 'fluoro_free', '{temperature}', 150, false),
  ('Polar Extreme', 'hydrocarbon', 'block', -30, -5, '{falling,fresh_set,man_made}', 'fluoro_free', '{base}', 150, false),
  ('Polar Extreme Silver', 'hydrocarbon', 'block', -30, -5, '{transformed}', 'fluoro_free', '{base}', 150, false),
  ('Speed Milk', 'liquid_glider', 'spray', -10, 10, '{}', 'fluoro_free', '{temperature}', null, false),
  ('Eco Liquo Skiwax', 'liquid_glider', 'spray', -10, 10, '{}', 'fluoro_free', '{temperature}', null, false),

  -- HFW (high fluorine) and LFW (low fluorine) paraffins
  ('HFW1 Nero', 'hydrocarbon', 'block', -2, 10, '{falling,fresh_set,transformed,man_made,wet}', 'high', '{temperature}', 140, false),
  ('HFW2', 'hydrocarbon', 'block', -6, 2, '{fine_grained,transformed,man_made}', 'high', '{temperature}', 140, false),
  ('HFW3', 'hydrocarbon', 'block', -12, -4, '{wet}', 'high', '{temperature}', 150, false),
  ('Nordic Ultra HFW Base', 'hydrocarbon', 'block', -10, 10, '{}', 'high', '{base}', 150, false),
  ('Racing LF', 'hydrocarbon', 'block', -10, 10, '{}', 'low', '{base,temperature}', 140, false),
  ('LFW1', 'hydrocarbon', 'block', -2, 10, '{wet}', 'low', '{temperature}', 140, false),
  ('LFW2', 'hydrocarbon', 'block', -8, 2, '{}', 'low', '{temperature}', 140, false),
  ('LFW2 NERO', 'hydrocarbon', 'block', -8, 2, '{dirty,transformed}', 'unknown', '{temperature}', 140, false),
  ('LFW3', 'hydrocarbon', 'block', -20, -4, '{transformed}', 'low', '{temperature}', 150, false),

  -- Highspeed and Fluorpowder (100% fluorine)
  ('Highspeed Powder Warm', 'powder', 'powder', -2, 15, '{wet}', 'high', '{powder}', 180, false),
  ('Highspeed Powder Middle', 'powder', 'powder', -8, 0, '{wet}', 'high', '{powder}', 180, false),
  ('Highspeed Powder Cold', 'powder', 'powder', -16, -6, '{}', 'high', '{powder}', 160, false),
  ('Highspeed Liquo Warm', 'liquid_glider', 'spray', 0, 15, '{wet}', 'high', '{top_coat}', null, false),
  ('Highspeed Liquo Middle', 'liquid_glider', 'spray', -8, 0, '{wet}', 'high', '{top_coat}', null, false),
  ('Highspeed Liquo Cold', 'liquid_glider', 'spray', -16, -6, '{}', 'unknown', '{top_coat}', null, false),
  ('Highspeed Stick Warm', 'top_coat', 'block', -2, 15, '{wet}', 'high', '{top_coat}', null, false),
  ('Highspeed Stick Middle', 'top_coat', 'block', -6, 6, '{wet}', 'high', '{top_coat}', null, false),
  ('Highspeed Stick Cold', 'top_coat', 'block', -16, -2, '{}', 'high', '{top_coat}', 160, false),
  ('M-silver Fluorstick', 'top_coat', 'block', -20, -5, '{transformed,man_made}', 'high', '{top_coat}', null, false),
  ('Fluorpowder VP 712-W', 'powder', 'powder', -2, 15, '{icy,wet}', 'high', '{powder}', 180, false),
  ('Fluorpowder VP S587', 'powder', 'powder', -5, 5, '{}', 'high', '{powder}', 180, false),
  ('Fluorpowder VP S600', 'powder', 'powder', -16, -2, '{}', 'high', '{powder}', 180, false),
  ('Fluorpowder VP S800', 'powder', 'powder', -2, 15, '{falling,fresh_set,wet}', 'high', '{powder}', 180, false),

  -- Skin waxes (for skin skis)
  ('UP Speedstick Warm', 'skin_care', 'block', -2, 15, '{wet}', 'high', '{skin_care}', 140, false),
  ('UP Speedstick Cold', 'skin_care', 'block', -16, -2, '{}', 'high', '{skin_care}', 140, false),
  ('UP Warm', 'skin_care', 'block', -2, 15, '{falling,fresh_set,wet}', 'high', '{skin_care}', 100, false),
  ('UP Allround', 'skin_care', 'block', -10, 10, '{}', 'low', '{skin_care}', null, false),
  ('Eco Skinwax', 'skin_care', 'block', -10, 10, '{}', 'fluoro_free', '{skin_care}', null, false),
  ('Eco Liquo Skinwax', 'skin_care', 'spray', -10, 10, '{}', 'fluoro_free', '{skin_care}', null, false),

  -- Cleaners
  ('Base cleaner', 'base_cleaner', 'liquid', null, null, '{}', 'unknown', '{cleaning}', null, false),
  ('Fluorine cleaner', 'fluoro_remover', 'liquid', null, null, '{}', 'unknown', '{cleaning}', null, false),
  ('Power Cleaner', 'wax_remover', 'liquid', null, null, '{}', 'unknown', '{cleaning}', null, false),
  ('Eco Cleaner', 'skin_cleaner', 'spray', null, null, '{}', 'unknown', '{cleaning}', null, false)
) as v(name, category, form, t_min, t_max, snow_types, fluoro, roles, iron, roto)
where b.name = 'HWK' and b.created_by is null
  and not exists (
    select 1 from public.products p
    where p.brand_id = b.id and p.created_by is null and lower(p.name) = lower(v.name)
  );
