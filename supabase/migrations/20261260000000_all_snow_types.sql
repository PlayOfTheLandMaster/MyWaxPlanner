-- "All snow types" is now all eight ticked, not an empty list (the owner's
-- call, 8 December 2026, looking at HWK A1 Allround on Account → Wax
-- details): an empty list reads as "nobody has said". The suggestions treat
-- all eight like an empty list (lib/catalogue/all-snow.ts), so this changes
-- what is shown, not what is picked.
--
-- Ticked here: shared waxes whose maker, or skiwax.ca (read 8 December 2026,
-- allowed for gaps), says they suit any snow. Only empty lists are filled.
--   HWK A1 Allround: "a universal wax for all snow types" (skiwax.ca)
--   Maplus GM Boost and Xcelerate Pro Liquid, Cold, Med and Hot: "Per tutti
--     i tipi di neve" (www.maplus.it, Dettagli tecnici)
--   Rex G21 and NF21 Blue Liquid: "an all snow types ... glide wax"; Rex
--     Purple Liquid Kick Wax: "in all snow types" (skiwax.ca)
--   Rode Base Glider Cold: "for all types of snow"; Racing WC Liquid Cold:
--     "all types of snow: natural or artificial, new or old"; RX22, RX32 and
--     RX42: "any ... snow condition, old or new snow" (skiwax.ca)
--   Skigo FF Grip Cold, Medium and Zero: "Universal snow types"; XC Violet:
--     "overall good in all snow types" (skiwax.ca)
--   Star Liquid Glide LG40: "for all snow types"; NEXT All Conditions Liquid
--     and Powder: "between newest and oldest snow" (skiwax.ca)
--   Swix PS5: "fresh, old or artificial snow"; PS6 and HS6: "natural and
--     artificial snow" (skiwax.ca)
--   Toko Express Rub-On: "all types of snow"; Nordic GripWax red: "new snow,
--     old snow and artificial snow" (skiwax.ca)
-- Rex NFX00 SISU White says "all snow types, best for transformed snow" and
-- keeps its one type: "best for" is the narrowing that matters.
update products p
set snow_types = '{falling,fresh_set,fine_grained,transformed,icy,wet,dirty,man_made}'::text[]
where p.created_by is null and cardinality(p.snow_types) = 0 and p.id in (
  'e1592e7b-f6f1-482f-908b-d84169afa68c', -- HWK A1 Allround
  'ac5cf1e6-e7af-43e0-86f5-8728aa5c28c9', -- Maplus GM Boost Cold
  '05dba1bc-9777-438a-9469-cfbc964c5041', -- Maplus GM Boost Med
  'd9a85da3-5908-4b98-a70c-30a1e192bf18', -- Maplus GM Boost Hot
  'e83eea70-45f3-4fff-937f-bf4532b05ca6', -- Maplus Xcelerate Pro Liquid Cold
  '1ec59c42-71a7-4a38-a907-b6ba602d6bcf', -- Maplus Xcelerate Pro Liquid Med
  '11d54ea8-e72e-4110-89b2-1b50ea4d1fd7', -- Maplus Xcelerate Pro Liquid Hot
  '350d6005-90ea-4979-bb1b-69e43ce11d8c', -- Rex G21 Blue Liquid
  '21e73fcf-6d05-44f9-9091-06ce843d32eb', -- Rex NF21 Blue Liquid
  'a941cd25-ec46-432f-b6e4-946567db3e80', -- Rex Purple Liquid Kick Wax
  '202dd44c-4a25-4a55-b45a-02551fe302bd', -- Rode Base Glider Cold
  'dd99d39f-3492-4df2-b655-bcc7871ab18c', -- Rode Racing WC Liquid Cold
  'e1b2da4d-f058-4cf1-9763-eba5c69636c1', -- Rode RX22 WC Glide
  '936c39ab-abf7-4ac8-a931-13dd580c4740', -- Rode RX32 WC Glide
  'f0256f0c-e96f-43e3-a080-4755f660eacb', -- Rode RX42 WC Glide
  '8d06e278-2de9-4c68-97f9-ac976c4a2f35', -- Skigo FF Grip Cold
  'd576ef57-3430-4eaf-9b0d-d1879ef39fca', -- Skigo FF Grip Medium
  '0dd889d2-98cc-4080-b91e-b1e00d8ef863', -- Skigo FF Grip Zero
  '2383af94-d864-49b7-ad46-7e5f2db5561a', -- Skigo XC Violet
  'cd1bb70b-4c56-491f-b89c-eb983c678af9', -- Star Liquid Glide LG40
  '7288475e-fe7a-420d-a351-a3bb453f8964', -- Star NEXT All Conditions Liquid
  'c1d5f6e0-44eb-48c0-a453-cbb7bf02248a', -- Star NEXT All Conditions Powder
  'a6537ce9-e6cd-437d-9c1e-879acfec3bf7', -- Swix PS5 Turquoise
  'e34a08f2-9b63-4e18-895b-4c6a2cd61a63', -- Swix PS6 Blue
  'd7664195-9f73-44d5-b280-b83be02bcc4e', -- Swix HS6 Blue
  '8a767451-917f-4899-9157-cf921697b21f', -- Toko Express Rub-On
  '6e69b547-104f-47f2-b715-01ca0de7573b'  -- Toko Nordic GripWax red
);
