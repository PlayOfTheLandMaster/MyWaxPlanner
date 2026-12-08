-- Swix PS5 Turquoise, the coldest of the PS training and base-prep
-- paraffins, added to the shared catalogue beside PS6 to PS10.
--
-- Source: Swix's own product page, read 8 December 2026
-- (https://swixsport.com/us/ski-wax/glide-wax/solid/ps5-turquoise-10c-18c-180g--PS05-18-V):
-- "Designed for temperatures from -10°C to -18°C ... low friction on all
-- snow types, including artificial snow ... Recommended iron temp.: 150°C."
-- USD 48 for 180 g. The owner asked for it after a ChatGPT list named it;
-- only the maker's page is used here.
--
-- As for the other PS waxes: an air range (Swix is an 'air' brand), no snow
-- range, fluoro-free (the Pro system is stated fluoro-free), roles base and
-- temperature. "All snow types" is stored as no snow types, which is what
-- PS6 to PS10 have: the engine reads an empty list as suiting any snow.
--
-- Skips the row if it exists (`where not exists`: shared rows have
-- created_by null, so `on conflict` never fires).

insert into public.products (
  brand_id, created_by, name, sku, category, form,
  published_temp_min_c, published_temp_max_c, temp_min_c, temp_max_c,
  snow_types, humidity_bands, fluoro_status, layer_roles, iron_temp_c,
  price, currency, buy_url, active
)
select
  b.id, null, 'PS5 Turquoise', 'PS05-18-V', 'hydrocarbon', 'block',
  -18, -10, null, null,
  '{}'::text[], '{}'::public.humidity_band[], 'fluoro_free'::public.fluoro_status,
  '{base,temperature}'::text[], 150,
  48, 'USD', 'https://swixsport.com/us/ski-wax/glide-wax/solid/ps5-turquoise-10c-18c-180g--PS05-18-V', true
from public.brands b
where b.name = 'Swix' and b.created_by is null
  and not exists (
    select 1 from public.products p where p.brand_id = b.id and p.created_by is null and p.name = 'PS5 Turquoise'
  );
