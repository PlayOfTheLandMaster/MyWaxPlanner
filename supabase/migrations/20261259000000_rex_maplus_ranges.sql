-- Ranges for Rex and Maplus waxes that had none, from the makers' own pages
-- (the owner's request, 8 December 2026). Only blanks are filled.

-- Rex: its importer's site, www.rexwax.cz (read 8 December 2026), prints
-- the range in each product's name, e.g. "115 Modrý, -2° .. -8°C". Rex's
-- North American site (rexwax-usa.com) prints no ranges, but its SKUs are the
-- same article numbers (Blue Kick Wax is 115), which is how each row was
-- matched. Rex is an air brand: the printed range. Rex's own site
-- (rexwax.com) is not reachable from here. Not found on either site, and so
-- still blank: the Racing Service kick waxes (33, 34, 35), 30G, 30GB,
-- TK-1814, the liquid kick waxes, Gold Liquid, the SISU waxes, G21g Black,
-- NFX Black New Snow Liquid and NFX00 SISU White (whose page says "all
-- temperatures").
update products p set published_temp_min_c = v.lo, published_temp_max_c = v.hi
from (values
  ('174528a7-1bf7-4519-a7cd-6b1314137b0a'::uuid, -15, -8),  -- 105 Green Kick Wax
  ('a2593800-244e-41c9-a490-02f013666526'::uuid, -8, -2),   -- 115 Blue Kick Wax
  ('70e6e3a7-39c8-4ed1-bf13-309a076fcc0c'::uuid, -4, -1),   -- 120 Blue Special Kick Wax
  ('548395ef-6316-433e-9705-7699194e1cb0'::uuid, -2, 0),    -- 122 Purple (Violet Special) Kick Wax
  ('6f54ca1a-d42b-47a1-9cc1-3f34cdddd59a'::uuid, -1, 1),    -- 131 Red Kick Wax
  ('9b1707fc-9f5d-4962-ac22-3fd00b69d2ba'::uuid, -10, -1)   -- 423 Original Blue Glider
) as v(id, lo, hi)
where p.id = v.id and p.created_by is null
  and p.published_temp_min_c is null and p.published_temp_max_c is null
  and p.temp_min_c is null and p.temp_max_c is null;

-- Maplus: www.maplus.it product pages, "Dettagli tecnici", read 8 December
-- 2026. On 6 December (20261245000000) these pages printed no range; they
-- now print TEMPERATURA NEVE (snow), so, as in that migration, the range goes
-- in temp_* and published_* stays empty. The shop's handles do not follow
-- the names (Xcelerate Pro 1 is /products/xcelerate-pro-3, Pro 3 is
-- xcelerate-pro-5); each row was matched by the page's own title. The iron
-- temperature is the page's "Applicazione" figure. Xcelerate Pro Liquid Med
-- still prints "6° / -12 °C" between Cold and Hot and is still left blank.
update products p set temp_min_c = v.lo, temp_max_c = v.hi
from (values
  ('34de7d02-c17b-4608-9a2a-1c5332122819'::uuid, -14, -7),  -- GM Block Performance Cold
  ('0285d296-6872-4af1-8012-6d8f16bb2f85'::uuid, -10, -4),  -- GM Block Performance Med
  ('d8977393-82c7-4557-8ff1-44b9ea9725f5'::uuid, -3, 0),    -- GM Block Performance Hot
  ('0c192248-4775-4d2c-83b6-a88bc7ae3ed9'::uuid, -14, -7),  -- GM Block Professional Cold
  ('b0e2926e-6c90-4533-bdc2-ebc055dc12b8'::uuid, -10, -4),  -- GM Block Professional Med
  ('fc1d6cd8-0d66-4fb0-992c-53fd26b1e693'::uuid, -3, 0),    -- GM Block Professional Hot
  ('99003114-ba34-4347-9c27-73e66b2b313c'::uuid, -14, -7),  -- GM Block Racing Base Cold
  ('2aac87a0-a132-44a6-9a5f-55e3c08f1481'::uuid, -10, -4),  -- GM Block Racing Base Med
  ('66aff8fe-f15e-492b-8088-b3a5ff273f2a'::uuid, -3, 0),    -- GM Block Racing Base Hot
  ('29a5d1d8-9aa9-458b-829d-52694ca14498'::uuid, -22, -8),  -- GM Boost Solid Cold
  ('7dab173a-3d0f-417b-ae6e-423f64dec69d'::uuid, -9, -2),   -- GM Boost Solid Med
  ('09ab983a-981b-4009-be02-e2cae632ca0e'::uuid, -3, 0),    -- GM Boost Solid Hot
  ('bd1793ce-3cb0-4d7e-9c50-3a5575472710'::uuid, -3, 0),    -- Speed 1
  ('e0465299-c919-4f58-9ea8-8fe7617b3111'::uuid, -7, -3),   -- Speed 2
  ('c8ff1f4d-0f84-431b-9187-98c1ab10f773'::uuid, -3, 0),    -- Xcelerate Pro 1
  ('2c2c24df-db1c-4fc1-b403-0d267b742b74'::uuid, -8, -2),   -- Xcelerate Pro 2
  ('91bab26b-ac11-4520-8817-4a1ddaf55a59'::uuid, -13, -7),  -- Xcelerate Pro 3
  ('b24d6900-2912-4e31-b062-8dbc9c31fbe7'::uuid, -22, -13)  -- Xcelerate Pro 4
) as v(id, lo, hi)
where p.id = v.id and p.created_by is null
  and p.published_temp_min_c is null and p.published_temp_max_c is null
  and p.temp_min_c is null and p.temp_max_c is null;

update products p set iron_temp_c = v.iron
from (values
  ('bd1793ce-3cb0-4d7e-9c50-3a5575472710'::uuid, 140),  -- Speed 1
  ('e0465299-c919-4f58-9ea8-8fe7617b3111'::uuid, 140),  -- Speed 2
  ('c8ff1f4d-0f84-431b-9187-98c1ab10f773'::uuid, 130),  -- Xcelerate Pro 1
  ('2c2c24df-db1c-4fc1-b403-0d267b742b74'::uuid, 140),  -- Xcelerate Pro 2
  ('91bab26b-ac11-4520-8817-4a1ddaf55a59'::uuid, 140),  -- Xcelerate Pro 3
  ('b24d6900-2912-4e31-b062-8dbc9c31fbe7'::uuid, 140)   -- Xcelerate Pro 4
) as v(id, iron)
where p.id = v.id and p.created_by is null and p.iron_temp_c is null;
