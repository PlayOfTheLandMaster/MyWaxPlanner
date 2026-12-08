-- Maplus GM Block Racing Base (Cold, Med, Hot) is applied cold with the
-- rotating wool brush, like the GM Block Performance and Professional blocks
-- already marked so. Maplus's own page (www.maplus.it, the product's
-- "COME SI USA"): "Applicare il dado sulla spazzola rotante in lana e passare
-- dalla punta alla coda la spazzola sulla soletta (dalle 6 alle 9 volte)".
-- The catalogue build missed it, so the plan said to iron these blocks.
-- No iron temperature is set: the maker gives none, as none is used.

update public.products
   set roto_wool = true
 where created_by is null
   and roto_wool = false
   and id in (
     '99003114-ba34-4347-9c27-73e66b2b313c', -- GM Block Racing Base Cold
     '2aac87a0-a132-44a6-9a5f-55e3c08f1481', -- GM Block Racing Base Med
     '66aff8fe-f15e-492b-8088-b3a5ff273f2a'  -- GM Block Racing Base Hot
   );
