-- Seven more shared waxes marked as a base under the day's glide wax
-- (graphite_base, 20261287000000), each from its maker's own words, read on
-- 20 December 2026 and chosen by the owner the same day:
--
--   Star MAP Black (starskiwax.com, special products): "graphite base was
--     designed to prep bases for cold and abrasive snow … can be used alone
--     or covered with C1".
--   Vola Graphite LM (vola-racing.com, bases): "Base graphitée, à utiliser
--     comme base antistatique" (a graphite base, to use as an antistatic base).
--   Rode Racing Glide Graphite (R 100G, Rode's 2024–25 catalogue, p. 4):
--     "Perfect as an underlayer for other products in intermediate and cold
--     conditions."
--   Rex Original Black Glider (rexwax-usa.com): "primarily used as a base
--     layer when the conditions get brutally cold".
--   Rex NF SISU Black Solid (rexwax-usa.com): "works on its own, or as a
--     base for NFX powders".
--   Vauhti RACE LDR Black (vauhti.fi, and the 26–27 catalogue p. 9): "works
--     as a base layer to enhance adhesion and longevity of the wax applied on
--     top". It is made with molybdenum, not graphite, so the plan calls it a
--     base wax rather than a graphite base.
--   Dominator GRAPHITE ZOOM (dominatorwax.com): an everyday training wax and
--     "a dependable foundation for additional race-day overlays" (the owner
--     chose to include it).
--
-- Not marked: Swix Marathon Black and TS10 Black ("alone or as a base", left
-- out at the owner's choice), Vauhti ONE Graphite and Service Wax Graphite,
-- Rex NF21g Black, Holmenkol Racing Black Bars, Toko Performance Paste Black
-- and Vola Graphite and Race Moly (their makers call them day's or care
-- waxes). Start's site could not be read from the coding session.
--
-- A marked wax with a printed range is used as the base only on a day its
-- range reaches (graphiteReaches in lib/recommend/engine.ts).

update public.products p set graphite_base = true
from public.brands b
where p.brand_id = b.id and b.created_by is null and p.created_by is null
  and (b.name, p.name) in (
    ('Star', 'MAP Black'),
    ('Vola', 'Graphite LM'),
    ('Rode', 'Racing Glide Graphite'),
    ('Rex', 'Original Black Glider'),
    ('Rex', 'NF SISU Black Solid'),
    ('Vauhti', 'RACE LDR Black'),
    ('Dominator', 'GRAPHITE ZOOM')
  );
