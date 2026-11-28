-- Skin care (skin waxes and sprays, e.g. Swix Skin Boost) moves from the Grip
-- group to Cleaners and solvents, at the owner's request: it sits beside the
-- skin cleaners in the wax box and in Add a wax's type list.
--
-- category_group is generated from category, so only its expression changes
-- (PostgreSQL 17's SET EXPRESSION rewrites the stored values). The category
-- itself stays 'skin_care', so the engine, which works by category and layer
-- role, still uses these products for a skin ski's skin_care layer. A wax
-- job's layer offers Cleaners and solvents on both glide and grip layers, so
-- skin care stays available there too. Matches CATEGORY_GROUPS in
-- src/lib/catalogue/labels.ts.

alter table public.products
  alter column category_group set expression as (
    case
      when category in ('base_prep', 'hydrocarbon', 'synthetic', 'liquid_glider',
                        'paste_glider', 'powder', 'top_coat') then 'glide'
      when category in ('hardwax', 'klister', 'binder', 'grip_spray') then 'grip'
      when category in ('base_cleaner', 'wax_remover', 'fluoro_remover',
                        'skin_cleaner', 'skin_care', 'citrus_solvent') then 'solvent'
      else 'consumable'
    end
  );
