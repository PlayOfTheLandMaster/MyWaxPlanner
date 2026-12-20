-- Three more waxes their makers say to use as a base under the day's wax
-- (graphite_base, 20261287000000), the owner's request of 20 December 2026,
-- from the makers' own words read that day:
--
--   Star MAP200 (already shared; www.starskiwax.com/it/paraffins/special-products/):
--     "MAP200 serve per preparare le solette apportando grafite e
--     migliorando l'ancoraggio della successiva sciolinatura" (MAP200
--     prepares the base, adding graphite and improving the hold of the wax
--     that follows).
--   Dominator RENEW G (already shared; dominatorwax.com, products.json):
--     "a deep-penetrating graphite base prep hot wax … creating an
--     antistatic foundation for subsequent wax applications".
--   HWK Prototyp W19 Powder Black (new; HWK's own shop,
--     www.skiwax.tirol/produkt/prototyp-w19-powder-black/, read through the
--     shop's product feed): "ein fluorfreies Rennwachs für feuchten bis
--     nassen Schnee. Es kann auch als Grundwachs für die UHX-Liquo, Prototyp
--     Spray und UHX-Block Wachse verwendet werden" (a fluoro-free race wax
--     for moist to wet snow; it can also be used as a base wax under UHX
--     Liquo, Prototyp Spray and UHX Block). "Allgemeiner Temperaturbereich:
--     0°C bis +10°C" (HWK prints no Nordic range for it, so the general one
--     is used), "Bügeltemperatur: ca. 140°C", powder, 40 g. "Feuchten bis
--     nassen Schnee" → wet. Its steps: iron at the stated temperature, let
--     cool 15 minutes, scrape (plexi scraper), brush and polish.

update public.products p set graphite_base = true
from public.brands b
where p.brand_id = b.id and b.created_by is null and p.created_by is null
  and (b.name, p.name) in (('Star', 'MAP200'), ('Dominator', 'RENEW G'));

insert into public.products (brand_id, name, category, form, published_temp_min_c, published_temp_max_c, iron_temp_c,
  snow_types, fluoro_status, layer_roles, graphite_base, maker_steps)
select b.id, 'Prototyp W19 Powder Black', 'powder', 'powder', 0, 10, 140,
  array['wet'], 'fluoro_free'::public.fluoro_status, array['powder','base'], true,
  'Iron in at about 140 °C (mind the room temperature and avoid smoke). Let it cool for 15 minutes, scrape with a plexi scraper, then brush and polish.'
from public.brands b
where b.name = 'HWK' and b.created_by is null
  and not exists (select 1 from public.products p where p.brand_id = b.id and p.created_by is null and p.name = 'Prototyp W19 Powder Black');
