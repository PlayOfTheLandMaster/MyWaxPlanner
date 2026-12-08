-- Filling gaps in shared waxes already in the catalogue (the owner's "All
-- three", 8 December 2026). Nothing is added and no figure already set is
-- changed: every update is guarded by "is null" or an empty list.
--
-- A and B come from skiwax.ca (a Canadian shop), read on 8 December 2026,
-- which the owner allowed for filling gaps on existing waxes only, never for
-- adding waxes and never over a maker's own figure. C is Swix's own pages.

-- A. Temperature ranges from the shop's product titles, e.g.
-- "Rode RX22 WC Glider Blue Melt Wax (-8C/-20C)". Rex, Rode and Star are
-- air brands, so the range is the printed (air) one. Rode's own site could
-- not be read from here (see CLAUDE.md).
update products p set published_temp_min_c = v.lo, published_temp_max_c = v.hi
from (values
  ('350d6005-90ea-4979-bb1b-69e43ce11d8c'::uuid, -12, -2),  -- Rex G21 Blue Liquid
  ('21e73fcf-6d05-44f9-9091-06ce843d32eb'::uuid, -12, -2),  -- Rex NF21 Blue Liquid
  ('8c35158d-c63e-4807-a171-b5aa8b7ab9e0'::uuid, -12, -2),  -- Rex NF21g Black New Snow Solid
  ('8b3f0059-4633-4745-991c-941fb441d107'::uuid, -20, 5),   -- Rex NF41 Pink/Green UHW Liquid
  ('93dec70f-7e16-4fe5-a8b0-5f2b5e69fad5'::uuid, -10, -1),  -- Rex NFX Blue Block
  ('a831e59d-3a73-4d39-bbf1-565b7c3cadd1'::uuid, -12, -2),  -- Rex NFX Blue Liquid
  ('1232970c-2eee-47ac-8c86-dd782fc311e7'::uuid, -10, -4),  -- Rex PowerGrip Blue
  ('1f06a033-f1f8-4670-a222-5b6238321187'::uuid, -20, -8),  -- Rex PowerGrip Green
  ('501f2126-6068-49b9-a574-c63429f8db78'::uuid, -5, 3),    -- Rex PowerGrip Purple
  ('70a1c8a7-a4ab-45eb-8adb-11bb9a435fce'::uuid, -20, 10),  -- Rode Liquid Glider Multigrade
  ('e3877fcb-e390-43ff-b0cb-dfe45d39e30e'::uuid, -15, -5),  -- Rode Racing Liquid Cold
  ('36432b4a-e31b-4d19-9a86-d3ffb69680e6'::uuid, -7, -2),   -- Rode Racing Liquid Med
  ('b16fba8f-09d7-4174-8fbf-9e4a657f4e1d'::uuid, -3, 0),    -- Rode Racing Liquid Warm
  ('dd99d39f-3492-4df2-b655-bcc7871ab18c'::uuid, -15, -5),  -- Rode Racing WC Liquid Cold
  ('7e0b1508-a686-4c4a-ba7d-3d71cbb6550f'::uuid, -7, -2),   -- Rode Racing WC Liquid Med
  ('cfaaf361-46ea-46b6-af3a-fb73684860e2'::uuid, -4, 0),    -- Rode Racing WC Liquid Warm
  ('817952c6-cef7-49b2-9e0e-f1ccdd06b719'::uuid, -2, 0),    -- Rode Racing WC Liquid Wet
  ('e1b2da4d-f058-4cf1-9763-eba5c69636c1'::uuid, -20, -8),  -- Rode RX22 WC Glide
  ('936c39ab-abf7-4ac8-a931-13dd580c4740'::uuid, -10, -4),  -- Rode RX32 WC Glide
  ('f0256f0c-e96f-43e3-a080-4755f660eacb'::uuid, -6, -1),   -- Rode RX42 WC Glide
  ('2595b9c5-4f91-47a6-9cdf-671231afb29d'::uuid, -3, 0),    -- Rode RX52 (shop: "New Snow")
  ('3ab64d66-e707-4a5f-aa57-77f9d4879a82'::uuid, -2, 0),    -- Rode RX62 (shop: "Old Snow")
  ('74eb1ea1-8860-4b07-ae2c-4b5d7f589b7c'::uuid, -3, 0)     -- Star NEXT Wet Spray
) as v(id, lo, hi)
where p.id = v.id and p.created_by is null
  and p.published_temp_min_c is null and p.published_temp_max_c is null
  and p.temp_min_c is null and p.temp_max_c is null;

-- B. Snow types from the shop's descriptions, each read by hand and mapped
-- onto the eight types as CLAUDE.md lists. Left out on purpose: "all snow
-- types" or "new or old" (an empty list already means any snow), words
-- about temperature only ("cold, aggressive", "squeaky"), lines saying what
-- a wax is not for, and descriptions that contradict each other. "Old snow"
-- is the app's own set: every type but falling and fresh_set.
update products p set snow_types = v.types
from (values
  ('2cf80539-b7a9-46b8-b9e0-07d06af502ac'::uuid, '{transformed,wet}'::text[]),  -- Rode Klister Multigrade: any coarse snow, wet or dry
  ('6d1b2e53-d613-4543-b2f1-a2be51eb6497'::uuid, '{wet}'::text[]),              -- Skigo FFA Yellow: any snow type as long as it's super wet
  ('d850206d-5725-4cbe-a480-b7d5f5f94126'::uuid, '{wet}'::text[]),              -- Skigo FFC Yellow: same
  ('d2c00792-2bf6-47e7-865a-f2fa8efcbe12'::uuid, '{wet}'::text[]),              -- Skigo FFT Yellow: same
  ('fc871469-9d0a-4fd1-8db5-2140c1926517'::uuid, '{icy,wet}'::text[]),          -- Skigo XC Klister Silver: ice and slush
  ('92905292-2885-4158-a002-30382f17b80d'::uuid, '{icy,wet}'::text[]),          -- Skigo XC Klister Universal: a mix of icy and wet
  ('31494353-f746-421e-adaa-52cca4881c65'::uuid, '{wet}'::text[]),              -- Start MFW Klister Red: wet snow
  ('3b2c8f90-6a87-44fc-99ca-9b1f7a645ec1'::uuid, '{transformed,wet}'::text[]),  -- Start MFW Klister Yellow: coarse-grained and wet
  ('ba8b6361-a55d-471f-8f78-8b77033ddd80'::uuid, '{fine_grained,transformed,wet}'::text[]), -- Swix K21S: coarse, transformed moist to wet fine-grained
  ('1f800906-eb22-495f-9bd5-2c7c6d05cb57'::uuid, '{transformed,icy,wet}'::text[]),          -- Swix K22: coarse, granular, wet to crust, corn
  ('2d2e98e7-31c4-4044-a605-cd3e14df2fb2'::uuid, '{fine_grained,transformed,wet}'::text[]), -- Swix KN33: moist fine-grained, transformed moist, frozen corn
  ('9b1b562b-5c36-4172-bbb4-c70e25cf966f'::uuid, '{transformed,wet}'::text[]),  -- Swix KN44: wet corn, frozen corn, transformed moist
  ('aa131a87-1d1c-452e-b667-b32e7f9826ea'::uuid, '{fine_grained,transformed}'::text[]), -- Swix KX40S: transformed and fine-grained
  ('652d63d8-b829-40b3-888a-466ae2012aa5'::uuid, '{transformed}'::text[]),      -- Swix KX45N: coarse-grained
  ('19fbe278-6e69-4070-b510-87cbb4ee10f8'::uuid, '{transformed,wet}'::text[]),  -- Swix KX65: wet and moist coarse corn
  ('143a7e62-a1a1-4538-b1c8-84f86ba8b593'::uuid, '{wet}'::text[]),              -- Toko Base Performance Hot Wax yellow: high-moisture and wet
  ('0427f059-6cbe-4493-9ee1-9a4ae8cfe1c0'::uuid, '{wet}'::text[]),              -- Toko Base Performance Liquid Paraffin yellow: same
  ('33ae0d2a-3575-440e-905f-fdc6ec4e3d00'::uuid, '{wet}'::text[]),              -- Toko High Performance Hot Wax warm: same
  ('f33da8cc-86b7-4a4a-8d47-1691601c659f'::uuid, '{wet}'::text[]),              -- Toko High Performance Liquid Paraffin yellow: same
  ('0bcd1f82-2d67-4ee0-8a32-9cfb22f5db33'::uuid, '{wet}'::text[]),              -- Toko Performance Hot Wax yellow: same
  ('047653be-593d-4744-8df5-a7d951b8de10'::uuid, '{wet}'::text[]),              -- Toko Jet Powder Top Finish Warm: high-moisture to wet
  ('612a8de8-8e4e-4c1b-800b-fbd2474bd317'::uuid, '{wet}'::text[]),              -- Toko Jet Liquid Top Finish Warm: same
  ('623a7d5e-2578-45d9-a010-1fec78eec1e7'::uuid, '{dirty,wet}'::text[]),        -- Vauhti RACE LDR Black: dirty or wet
  ('43ee3553-ffa2-4743-8eb5-06904742ac9c'::uuid, '{dirty,wet}'::text[]),        -- Vauhti RACE LDR Black Powder: same
  ('7cdb552e-621c-46c3-a9dd-5491e9ee96c1'::uuid, '{falling,fresh_set,wet}'::text[]), -- Vauhti RACE Pink Liquid: fresh moist snow
  ('3603e5bb-2203-4c01-9cbb-2266f5a7245c'::uuid, '{falling,fresh_set,wet}'::text[]), -- Vauhti RACE Pink Powder: same
  ('2618c970-8727-40b3-9ad2-f8b4bdf2f3c8'::uuid, '{wet}'::text[]),              -- Vauhti TOP RACE Red Block: humid-wet
  ('0b09b453-b655-4868-87d2-1451e0eb8974'::uuid, '{fine_grained,transformed,icy,wet,dirty,man_made}'::text[]), -- Vauhti TOP RACE Blue: was "Old Snow Cold"
  ('8342fd51-29cc-45ab-a0f2-f13886e4405a'::uuid, '{fine_grained,transformed,icy,wet,dirty,man_made}'::text[]), -- Vauhti TOP RACE Violet: was "Old Snow LDR"
  ('20ea60c5-ae0f-41e3-9848-fc1988a6b199'::uuid, '{fine_grained,transformed,icy,wet,dirty,man_made}'::text[]), -- Vauhti TOP RACE MoS2: was "Old Snow Black"
  ('8c35158d-c63e-4807-a171-b5aa8b7ab9e0'::uuid, '{falling,fresh_set}'::text[]), -- Rex NF21g: "New Snow" in its name
  ('2595b9c5-4f91-47a6-9cdf-671231afb29d'::uuid, '{falling,fresh_set}'::text[]), -- Rode RX52: shop title "New Snow"
  ('3ab64d66-e707-4a5f-aa57-77f9d4879a82'::uuid, '{fine_grained,transformed,icy,wet,dirty,man_made}'::text[]) -- Rode RX62: shop title "Old Snow"
) as v(id, types)
where p.id = v.id and p.created_by is null and cardinality(p.snow_types) = 0;

-- C. Old-snow ranges for Swix hard grip waxes, from Swix's own product pages
-- (swixsport.com/us/ski-wax/kick-wax/…, read 8 December 2026): each prints
-- "Temperature Low/High Transformed Snow (°C)", e.g. V20 "on old or
-- transformed snow from -10°C to -18°C". The new-snow figures on those pages
-- match the ranges already stored. Swix is an air brand, so these go in the
-- old printed range, as V30, V45 and VR40 already have. The klisters' pages
-- give one range only.
update products p set old_published_temp_min_c = v.lo, old_published_temp_max_c = v.hi
from (values
  ('9db233d1-e93f-4db4-9cb0-55d01fd6d2f1'::uuid, -30, -15), -- V05 Polar
  ('62c42593-ce21-41c6-8940-f6e860e0f47b'::uuid, -18, -10), -- V20 Green
  ('d92f2081-4ab9-43f9-9fbf-fb3b2de7c3d4'::uuid, -10, -3),  -- V40 Blue Extra
  ('cd928ffb-3396-43fb-9497-537bd73e4349'::uuid, -3, -1),   -- V50 Violet
  ('fd4cb8ba-cec2-4741-ad30-2e94d401d8b1'::uuid, -2, 0),    -- V55 Red Special
  ('277b4695-3c96-4e64-8e31-88e88eed84ca'::uuid, -1, 1),    -- V60 Red/Silver
  ('4bfe8941-2372-4d44-876e-00d7658bfc16'::uuid, -20, -12), -- VP30 Pro Light Blue
  ('5120bb55-2b03-4625-80ce-ef96828e7224'::uuid, -14, -5),  -- VP40 Pro Blue
  ('d0b15f4d-2223-43b6-950a-8cc89eec9164'::uuid, -8, -3),   -- VP45 Pro Blue/Violet
  ('925476b1-f24f-42e9-9c16-cbc2206db883'::uuid, -6, -1),   -- VP50 Pro Light Violet
  ('750e110c-6292-47ac-9fa5-a29732a15c78'::uuid, -5, 0),    -- VP55 Pro Violet
  ('1b4d3d2e-611b-4d7a-bea7-d47b8ead43ad'::uuid, -4, 1),    -- VP60 Pro Violet/Red
  ('72745e99-ff81-4a69-9a00-08832a159637'::uuid, -4, 0),    -- VP65 Pro Black/Red
  ('0abc2615-14e7-460a-bab5-d95975f5810c'::uuid, -1, 2)     -- VP70 Pro Yellow
) as v(id, lo, hi)
where p.id = v.id and p.created_by is null
  and p.old_published_temp_min_c is null and p.old_published_temp_max_c is null;
