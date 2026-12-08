-- Maplus GM Solid (Cold, Med, Hot): the owner asked for "GM Base Solid", the
-- name a search result gave it; Maplus calls it GM Solid, and it was already
-- in the catalogue with the maker's figures (www.maplus.it, each product's
-- "Dettagli tecnici", read 8 December 2026):
--   Cold  TEMPERATURA NEVE -8 / -22 °C, Applicazione 150 °C
--   Med   TEMPERATURA NEVE -2 / -9 °C,  Applicazione 130 °C
--   Hot   TEMPERATURA NEVE  0 / -3 °C,  Applicazione 140 °C
-- all ironed, scraped and brushed ("Far colare la sciolina … con il ferro").
-- The search result's 150 °C for Med is the Cold figure; the page wins.
-- Only TIPO DI NEVE was missing: "Per tutti i tipi di neve", so all eight
-- snow types (the 20261260000000 rule). Humidity (40–90 %, Hot 50–100 %) is
-- not mapped: the app's three bands have no percentages to match against.

update public.products
   set snow_types = '{falling,fresh_set,fine_grained,transformed,icy,wet,dirty,man_made}'::text[]
 where created_by is null
   and cardinality(snow_types) = 0
   and id in (
     'a2cf07cd-7453-45ec-95e3-a3bdce2aac54', -- GM Solid Cold
     '2da2afd8-7dca-47ce-a3af-064e61644784', -- GM Solid Med
     'aa2620ae-5371-416c-8439-c6c6102467de'  -- GM Solid Hot
   );
