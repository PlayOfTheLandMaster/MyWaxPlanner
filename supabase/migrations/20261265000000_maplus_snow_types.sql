-- Snow types for Maplus waxes, from each product's own page on www.maplus.it
-- ("Dettagli tecnici", TIPO DI NEVE), read 8 December 2026. Mapped onto the
-- eight snow types by the rule in CLAUDE.md:
--   "Per tutti i tipi di neve" / "Tutte le condizioni" (all snow types,
--     all conditions)              → all eight (the 20261260000000 rule)
--   "Per nevi trasformate o cadenti" (transformed or falling snow)
--                                  → falling, fresh_set, transformed
-- Left blank on purpose: Gripwax Silver K14 ("Neve asciutta prima di
-- bagnarsi", dry snow before it turns wet: a moisture, not a type),
-- Light Violet S15 ("Condizioni critiche da No Wax"), Orange S10 (a base for
-- other sticks), Arctic Base, Med Base, Soft Base and XSoft Base (the field
-- is TIPO DI SCIOLINA there, the kind of wax, not the snow), and Xcelerate
-- Pro 1–4, Yellow, Arctic Base Powder Additive and Universal Skin Spray,
-- whose pages print no snow type. Only empty lists are filled.

update public.products
   set snow_types = '{falling,fresh_set,fine_grained,transformed,icy,wet,dirty,man_made}'::text[]
 where created_by is null and cardinality(snow_types) = 0 and id in (
  'f12f75cf-62f6-43b0-82f9-40fe97d0b92d', -- BP10 Liquid Cold
  'b1aa7c2a-424c-4358-8c81-d19855873d72', -- BP10 Liquid Hot
  '3d97a4f9-048b-4614-9bf2-93a2b71ddf1b', -- BP10 Liquid Med
  '41e1d2c7-f9f2-4470-aa63-b0509ff99660', -- BP10 Solid Red
  'e16ac12b-09c1-4429-9cf2-cda037e21e84', -- BP10 Solid Violet
  'f6e7330b-f51e-4eba-81c4-057aaf1b4ccf', -- BP10 Solid Yellow
  '3a43703d-e67e-4a0d-a9a2-fbfc88d18717', -- GM Base Gel Cold
  'e1627a49-4296-47f9-a3e5-8de98dc05057', -- GM Base Gel Hot
  'cfdc586c-1f55-406a-a6dd-10ceaa47d3eb', -- GM Base Gel Med
  'a268fc44-55e3-48c9-90b0-529c54697e60', -- GM Powder Cold
  '7f7f87cc-c63e-411f-8231-37d21d71d65f', -- GM Powder Hot
  '5e24d6ce-863b-4230-9c68-6f1be73d8f0d', -- GM Powder Med
  '7d27bce5-0d9b-4dfd-9055-b8d31002b369', -- Gripwax Red S16 ("Tutte le condizioni")
  '2da2e3a4-6811-44f1-ae1e-4d068a845e02', -- Universal Cream
  '6730fea1-8a18-4b19-b211-5bfef182abf3', -- Universal Tour Liquid
  '59146ac1-d1b2-471c-970b-dfa8b8d88298', -- Xcelerate Pro Powder Cold
  '10c9c656-f062-440c-ae58-37d0f87e9c67', -- Xcelerate Pro Powder Hot
  'e398d047-0e08-4c0a-a12e-e61a9e02943e', -- Xcelerate Pro Powder Med
  '27b61c4a-5030-4eae-a0ec-181f9344e56f', -- Arctic Base Liquid
  'b00dfb76-b044-4c38-b9a0-e3ef7c94e466'  -- Soft Base Liquid
);

update public.products
   set snow_types = '{falling,fresh_set,transformed}'::text[]
 where created_by is null and cardinality(snow_types) = 0 and id in (
  '34de7d02-c17b-4608-9a2a-1c5332122819', -- GM Block Performance Cold
  'd8977393-82c7-4557-8ff1-44b9ea9725f5', -- GM Block Performance Hot
  '0285d296-6872-4af1-8012-6d8f16bb2f85', -- GM Block Performance Med
  '0c192248-4775-4d2c-83b6-a88bc7ae3ed9', -- GM Block Professional Cold
  'fc1d6cd8-0d66-4fb0-992c-53fd26b1e693', -- GM Block Professional Hot
  'b0e2926e-6c90-4533-bdc2-ebc055dc12b8', -- GM Block Professional Med
  '99003114-ba34-4347-9c27-73e66b2b313c', -- GM Block Racing Base Cold
  '66aff8fe-f15e-492b-8088-b3a5ff273f2a', -- GM Block Racing Base Hot
  '2aac87a0-a132-44a6-9a5f-55e3c08f1481', -- GM Block Racing Base Med
  '29a5d1d8-9aa9-458b-829d-52694ca14498', -- GM Boost Solid Cold
  '09ab983a-981b-4009-be02-e2cae632ca0e', -- GM Boost Solid Hot
  '7dab173a-3d0f-417b-ae6e-423f64dec69d'  -- GM Boost Solid Med
);
