-- A graphite base layer under the day's glide wax (the owner's request and
-- choices, 20 December 2026).
--
-- products.graphite_base marks a wax its maker says to iron in first, under
-- the day's glide wax. Skigo, on every FFT Graphite Glider page and on each
-- of its race glide waxes (shopen.skigo.se, read 20 December 2026):
--   "FFT Graphite är basen vid en tävlings vallning ... Använd som underlag
--    för det paraffin som gäller för dagen. Ska/bör alltid används som
--    underlagsparaffin vid tävlingspreparering av skidorna." (the base of a
--    race waxing; under the day's glide wax; should always be the base layer
--    when preparing skis for racing). It seals off the old wax, is hard and
--    durable, helps the day's wax bind, and repels dirt.
--
-- The engine then offers it as the base layer: in a race plan always, and in
-- an everyday plan on dirty, icy, old (transformed) or man-made snow (the
-- owner's trigger). Only Skigo's says so in its own words today; mark another
-- maker's wax only from that maker's print. Safe to run twice.

alter table public.products
  add column if not exists graphite_base boolean not null default false;

update public.products p
set graphite_base = true
from public.brands b
where p.brand_id = b.id
  and lower(b.name) = 'skigo' and b.created_by is null
  and p.created_by is null
  and p.name = 'FFT Graphite Glider';
