-- Liquid glide waxes for a recreational plan's glide (temperature) layer.
--
-- The default rules (20261119000000) offered only hydrocarbon, synthetic and
-- paste glide waxes there; liquid glide appeared only as a race top coat. A
-- skier whose box held only liquids (the owner's Vauhti liquids, at +3.5 °C
-- air in Canmore) got no glide wax suggested at all, even with HF Mid
-- (+5 to -8 °C) in the box: the engine never considered the category.
--
-- Weight 1, like synthetic: block hydrocarbon (2) still leads when both are
-- in the box, but a box of liquids gets a suggestion. Race plans keep liquids
-- as their top coat. Safe to run twice.

insert into public.rules
  (technique, mode, layer_role, snow_temp_min_c, snow_temp_max_c, snow_types, snow_humidity_bands, product_category, weight, notes)
select null, 'recreational', 'temperature', null, null, '{}', '{}', 'liquid_glider', 1, 'Quick option without an iron'
where not exists (
  select 1 from public.rules
  where mode = 'recreational' and layer_role = 'temperature' and product_category = 'liquid_glider' and technique is null
);
