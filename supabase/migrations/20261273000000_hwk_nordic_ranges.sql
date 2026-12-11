-- HWK now prints a separate Nordic range on its own shop (www.skiwax.tirol,
-- Nordic category page, saved by the owner on 11 December 2026). Four shared
-- waxes differed from it; the owner chose the Nordic figures ("Yes, change the
-- four HWK ranges to Nordic"). Printed air ranges, as for the rest of HWK.
--   UHX Block Cold 26     "Nordic −15 −10 °C"  (was −15 to −8)
--   UHX Powder Cold 26    "Nordic −20 −10 °C"  (was −25 to −7)
--   UHX Block Warm 26     "Nordic 0 +15 °C"    (was −2 to +10)
--   UHX Liquo Spray Warm  "Nordic 0 +15 °C"    (was −2 to +10)
-- Matched by id, and only where the old figure is still there.

update products set published_temp_min_c = -15, published_temp_max_c = -10, updated_at = now()
where id = '2aadd6ab-efc8-4fe3-b566-ace5867704d2' and published_temp_min_c = -15 and published_temp_max_c = -8;

update products set published_temp_min_c = -20, published_temp_max_c = -10, updated_at = now()
where id = 'e020fd73-f35a-424c-9d8a-c7340a46ea46' and published_temp_min_c = -25 and published_temp_max_c = -7;

update products set published_temp_min_c = 0, published_temp_max_c = 15, updated_at = now()
where id = '66bc602a-48e3-42e4-b3c9-cfe34f7ee9b4' and published_temp_min_c = -2 and published_temp_max_c = 10;

update products set published_temp_min_c = 0, published_temp_max_c = 15, updated_at = now()
where id = '3ec2b34c-7ade-42c2-8a3a-da58034b706a' and published_temp_min_c = -2 and published_temp_max_c = 10;
