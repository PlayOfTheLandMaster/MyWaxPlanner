-- Snow types for 74 shared waxes, from the makers' own words, read
-- 8 December 2026 (the catalogue-refresh skill records the method). Mapped
-- onto the eight snow types by CLAUDE.md's rule and the readings in that
-- skill: "all snow types" or "all conditions" → all eight; "all, best for X"
-- → X; "except X" → all but X; new/falling → falling, fresh_set;
-- fine-grained → fine_grained; old/transformed/coarse/in transformation →
-- transformed; moist/wet → wet; ice/hard/glazed → icy; artificial → man_made.
-- Only empty lists are filled, matched by id. Each group quotes its page.
--
-- Left blank on purpose (no snow type on the page, or words that describe
-- temperature or the wax rather than the snow):
--   Star: C1, MAP Black, MAP200, NF line ("dry and cold"), NEXT Durable,
--     K1 Base, Easy Glide, NEXT Block/Base/Powder/Sponge, NF Sponge, Target,
--     Uniblock.
--   Skigo: Cold Powder Booster, Extra Base Strong, FFT Graphite Glider, XC Base.
--   Swix: HS7/8/10, PS7/8, HSL and PSL (Swix lists its liquids per colour,
--     and they differ), KB20, Skin Boost, VR40 (no page).
--   Toko: "kalte und aggressive" and "mittlere" lines (temperature), RS
--     Premix ("diverse"), Nordic base waxes and klisters, GripWax X-Cold,
--     X-Cold Powder; High Performance Powder and Natural Speed have no page.
--   Vauhti: RACE LDR ("various snow conditions" is not all), HF Mid Quick
--     Glide and LF Polar Liquid (no page).
--   Masterwax: the Cold, Extreme Cold and Ultra 8 waxes and Master Power
--     Racing Medium ("normal / extreme cold winter snow").
--   Rex: no page prints a snow type. HWK: its shop, skiwax.tirol, was
--     unreachable (it is not Holmenkol). Rode and Start: unreadable here.

-- Star: www.starskiwax.com (English and /it/ line pages)
-- starskiwax.com: AFU "All snow"; LG20 "all snow types"; Skin Wax "suitable for all snow"
update public.products set snow_types = '{falling,fresh_set,fine_grained,transformed,icy,wet,dirty,man_made}'::text[]
 where created_by is null and cardinality(snow_types) = 0 and id in (
  'c2536b81-7c12-4d52-ab5c-6f88fd8d9b12', -- AFU
  '4a43d7ce-9b5b-4302-bfe0-17a2f7129849', -- Liquid Glide LG20
  '7902b926-4d04-47b6-91b8-752ed2e96af6', -- Skin Wax Minus
  '9ddb5b2f-1494-45a3-89ae-a8900b04671f'  -- Skin Wax Plus
);

-- Skigo: shopen.skigo.se (Skigo's own shop)
-- shopen.skigo.se: "alla/samtliga snötyper" (all snow types)
update public.products set snow_types = '{falling,fresh_set,fine_grained,transformed,icy,wet,dirty,man_made}'::text[]
 where created_by is null and cardinality(snow_types) = 0 and id in (
  '2b9d3169-e030-4b1e-abd6-a20edc0b9d87', -- Base Spray
  '95d9d5b9-7d96-437b-b382-75a7e91b3886', -- FFA Blue Glider
  'f49b3ec5-2272-4e24-93cc-b0f91e4b72a5', -- FFA Fleeting Blue
  'c26b8c8a-9a9e-47da-a547-507eef987cd9', -- FFA Green Glider
  '9b4e6315-a2cf-4347-887c-62803deb3550', -- FFC Blue Fleeting
  'b7eb61ee-fb9a-4c34-8bb5-eaa297686fec', -- FFC Green Glider
  '49f6ad07-f182-4369-b696-57df952295d5', -- FFC LDQ 157 3.0 Glider
  '1554ffbf-128e-4573-8a4c-4714e525a4b5', -- FFC Violet Fleeting
  '05080ca8-b9e9-4bcf-82dd-ccb563c031d4', -- FFR Blue Powder
  '24bf5511-d201-4043-9b0d-284d8bf450d8', -- FFR Grip Red
  'ff068d10-4585-4b00-ac4d-e9b1ce1a55ee', -- FFR Grip Yellow
  '4095d5e1-7fbb-4649-80cd-90a2cea27319', -- FFR LDQ Powder 3.0
  'c7417d60-23b4-474e-8e14-6612ce5a94a5', -- FFR Liquid Green
  '13643e8b-7b6f-41c0-a3f8-57a1b3a33f63', -- FFR Red Powder
  'eadd74f4-3d72-4dcd-80eb-4f08fe50ab56', -- FFR Yellow Powder
  '58fbb35c-0847-4c8c-a62b-4c90524d2cdc', -- FFT Blue Fleeting
  'dad9b221-a3dd-418f-9bc1-102b4cca0169', -- FFT Blue Glider
  '49c84f74-442c-4b58-b973-2e51c51ce4af', -- FFT Green Glider
  'd6731aa8-a4f0-483e-80cb-f5c6e4b41f7c', -- GRP Ground Race Preparation
  'fe5b5766-2b72-42fa-9fdc-1c411e4359ff', -- WC Grip Wax
  '6f7ff9a9-1743-4a53-9b1a-b40a5466a983', -- XC Green
  '78c07aef-a90f-4402-b386-8c507dc13b97', -- XC Orange
  '53abab1e-3888-498c-b085-12201a6b12b0'  -- XC Red
);
-- shopen.skigo.se: "alla/samtliga fören", "alla förhållanden" (all conditions)
update public.products set snow_types = '{falling,fresh_set,fine_grained,transformed,icy,wet,dirty,man_made}'::text[]
 where created_by is null and cardinality(snow_types) = 0 and id in (
  'b766b1dd-631f-4102-b05b-5cafac9474bd', -- CM26
  '77ae0e07-6223-4741-904b-e4f835ea9d7e', -- Lager 157 Eco Training
  'a3e0e0c0-8f7d-41a0-bd1b-89a33e4fd742', -- XC Glider Blue
  '322ff795-3bf2-4449-9287-b501ca141efb', -- XC Glider Violet
  'e57b2cc3-36b5-487f-a3b8-bead980d25d8'  -- FFC Blue Glider
);
-- shopen.skigo.se: "samtliga snötyper … Rekommenderas inte för våtsnö som övergår till frusen eller hård snö": all but icy
update public.products set snow_types = '{falling,fresh_set,fine_grained,transformed,wet,dirty,man_made}'::text[]
 where created_by is null and cardinality(snow_types) = 0 and id in (
  '28ec5160-49f5-46c1-b909-d2194cdfd9b0'  -- FFR Liquid Blue
);

-- Masterwax: Masterwax's 2025 catalogue PDF (the owner's copy; masterwax sites are unreachable here)
-- 2025 catalogue: "For new and transformed snow"
update public.products set snow_types = '{falling,fresh_set,transformed}'::text[]
 where created_by is null and cardinality(snow_types) = 0 and id in (
  'd5c35342-bcd0-4cae-8c8a-8bd2dec17987'  -- Master Power Professional Medium
);
-- 2025 catalogue: "Very good for new snow conditions and in transformation"
update public.products set snow_types = '{falling,fresh_set,transformed}'::text[]
 where created_by is null and cardinality(snow_types) = 0 and id in (
  '7562f353-be24-440a-abf5-6456097fc793', -- Liquid Fluorfree Cold
  'feccd5dc-9e44-4c88-b0f8-7ee5f1a84580'  -- Liquid Low Fluor Cold
);
-- 2025 catalogue: "For little transformed snow. For all condition." (all, best for X: X alone)
update public.products set snow_types = '{transformed}'::text[]
 where created_by is null and cardinality(snow_types) = 0 and id in (
  '1aae1b88-c11f-4ef4-bcb0-73a8b72294d6', -- Racing High Fluor Medium
  'd8cc578e-1c2b-43c6-adf9-d6a795553aad', -- Racing Low Fluor Medium
  '53fdb979-204f-4480-b848-b9088310cc7a'  -- Racing Fluorfree Medium
);

-- Swix: swixsport.com/us product pages
-- "newer, clean snow"
update public.products set snow_types = '{falling,fresh_set}'::text[]
 where created_by is null and cardinality(snow_types) = 0 and id in (
  '02a5b532-4792-4ae7-bd54-763ae6b38873'  -- DHP White Marathon
);
-- "soft, wet snow"
update public.products set snow_types = '{wet}'::text[]
 where created_by is null and cardinality(snow_types) = 0 and id in (
  '595373a2-a0fd-437a-a058-3c5d1d108d78'  -- PS10 Yellow
);
-- "ice and hard snow"
update public.products set snow_types = '{icy}'::text[]
 where created_by is null and cardinality(snow_types) = 0 and id in (
  '9dca3607-7fb7-4034-a4d4-ff9d1f643e32'  -- KX20 Green Base Klister
);
-- "coarse-grained snow"
update public.products set snow_types = '{transformed}'::text[]
 where created_by is null and cardinality(snow_types) = 0 and id in (
  '518c4506-db3e-4d41-847c-231767ba7f99'  -- KX35 Violet Spec. Klister
);
-- "new, falling snow … old or transformed snow"
update public.products set snow_types = '{falling,fresh_set,transformed}'::text[]
 where created_by is null and cardinality(snow_types) = 0 and id in (
  '9db233d1-e93f-4db4-9cb0-55d01fd6d2f1', -- V05 Polar Hardwax
  '62c42593-ce21-41c6-8940-f6e860e0f47b', -- V20 Green Hardwax
  '30daa522-f1e2-4e78-9041-cdac1406ba9d', -- V30 Blue Hardwax
  'd92f2081-4ab9-43f9-9fbf-fb3b2de7c3d4', -- V40 Blue Extra Hardwax
  'b83b6feb-b793-4a5c-9489-71fa454dd8a0', -- V45 Violet Special Hardwax
  'cd928ffb-3396-43fb-9497-537bd73e4349'  -- V50 Violet Hardwax
);
-- "moist (or wet) new snow … older, coarse-grained snow"
update public.products set snow_types = '{falling,fresh_set,transformed,wet}'::text[]
 where created_by is null and cardinality(snow_types) = 0 and id in (
  'fd4cb8ba-cec2-4741-ad30-2e94d401d8b1', -- V55 Red Special Hardwax
  '277b4695-3c96-4e64-8e31-88e88eed84ca'  -- V60 Red/Silver Hardwax
);
-- "new and fine-grained snow … old/transformed snow"
update public.products set snow_types = '{falling,fresh_set,fine_grained,transformed}'::text[]
 where created_by is null and cardinality(snow_types) = 0 and id in (
  '4bfe8941-2372-4d44-876e-00d7658bfc16', -- VP30 Pro Light Blue
  '5120bb55-2b03-4625-80ce-ef96828e7224', -- VP40 Pro Blue
  'd0b15f4d-2223-43b6-950a-8cc89eec9164', -- VP45 Pro Blue/Violet
  '925476b1-f24f-42e9-9c16-cbc2206db883', -- VP50 Pro Light Violet
  '72745e99-ff81-4a69-9a00-08832a159637'  -- VP65 Pro Black/Red
);
-- VP55 "fuktig, ny eller finkornet snø … eldre/omdannet"; VP70 "moist and slightly wet new snow … coarse or transformed"
update public.products set snow_types = '{falling,fresh_set,fine_grained,transformed,wet}'::text[]
 where created_by is null and cardinality(snow_types) = 0 and id in (
  '750e110c-6292-47ac-9fa5-a29732a15c78', -- VP55 Pro Violet
  '0abc2615-14e7-460a-bab5-d95975f5810c'  -- VP70 Pro Yellow
);
-- "moist fresh snow, glazed tracks, and older coarse snow"
update public.products set snow_types = '{falling,fresh_set,fine_grained,transformed,wet,icy}'::text[]
 where created_by is null and cardinality(snow_types) = 0 and id in (
  '1b4d3d2e-611b-4d7a-bea7-d47b8ead43ad'  -- VP60 Pro Violet/Red
);

-- Vauhti: vauhti.fi product pages
-- vauhti.fi: "kaikilla lumi- ja sääolosuhteilla" ("in all snow types and weather conditions")
update public.products set snow_types = '{falling,fresh_set,fine_grained,transformed,icy,wet,dirty,man_made}'::text[]
 where created_by is null and cardinality(snow_types) = 0 and id in (
  '1ed0ed1b-3116-47e0-a79a-0258023da0d6', -- UP Polar
  '49e03075-2e12-42b4-825a-fb09f402c0de', -- UP Polar Liquid
  '13b42237-2604-45fe-b837-0ef043f2486f', -- UP Universal
  '0aa48649-55b0-40df-89ce-dde66f883401', -- UP Universal Liquid
  '5a12de0c-8927-4c5b-9599-d23eabaf865b'  -- PURE UP Cold Liquid
);
-- vauhti.fi, GW Polar flytande: "i alla snötyper"
update public.products set snow_types = '{falling,fresh_set,fine_grained,transformed,icy,wet,dirty,man_made}'::text[]
 where created_by is null and cardinality(snow_types) = 0 and id in (
  'c0cc4468-3382-40a8-8181-a8b70cb458f2'  -- Pace GW Polar Liquid
);

-- Toko: www.toko.ch product pages (German)
-- toko.ch: "Für alle Schneearten und Schneetemperaturen" / "Für alle Schneearten und Temperaturen"
update public.products set snow_types = '{falling,fresh_set,fine_grained,transformed,icy,wet,dirty,man_made}'::text[]
 where created_by is null and cardinality(snow_types) = 0 and id in (
  '3ce9aeff-7672-4dd1-9237-0756fdcc9fb3', -- All-in-one Hot Wax universal
  '933f5a75-a446-41e4-a403-9badad344dc8'  -- All-In-One Wipe & Brush
);
-- toko.ch: "für alle Schneearten und Temperaturen"
update public.products set snow_types = '{falling,fresh_set,fine_grained,transformed,icy,wet,dirty,man_made}'::text[]
 where created_by is null and cardinality(snow_types) = 0 and id in (
  '218f09ec-25e6-44e5-9df1-83cf80644c8f', -- Express Grip & Glide
  '6ad41ea8-e495-40cb-b4d9-4dcf5bb9983f', -- Express Grip & Glide Pocket
  '6f133446-4a6f-407e-b3fa-0d764d9eed57', -- Express Maxi
  'b9ceb583-3ad7-4520-8926-64658ea849d7', -- Express Paste Wax
  '6f303aca-d237-4df2-b801-d51e2de4a7cb'  -- Express Pocket
);
-- toko.ch: "bei Neu-, Alt- und Kunstschnee"
update public.products set snow_types = '{falling,fresh_set,transformed,man_made}'::text[]
 where created_by is null and cardinality(snow_types) = 0 and id in (
  'fe5ac0c7-36ff-4f0f-b9a0-b5ba5ea285a2'  -- Nordic KlisterSpray Universal
);
-- toko.ch: "hartgepressten, kompakten Schnee" (hard-pressed, compact snow)
update public.products set snow_types = '{icy}'::text[]
 where created_by is null and cardinality(snow_types) = 0 and id in (
  'fd6d9608-280d-4176-b412-a87e291ac4b4'  -- Nordic GripWax blue
);