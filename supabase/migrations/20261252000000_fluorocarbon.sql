-- A "Fluorocarbon" type in the Glide group, at the owner's request (7 December
-- 2026): for fluoro glide waxes, which the owner keeps for recreational use.
-- Powders stay their own type and carry their fluoro mark in fluoro_status, as
-- every wax does (the owner's call: "leave powder in powder").
--
-- Race plans never use a fluoro wax (scoreProduct refuses low and high fluoro
-- for race), so the one rule added is the recreational temperature layer, at
-- the weight of synthetic and liquid glide. Without a rule the type would be
-- invisible to the planner (CLAUDE.md: the rules decide).
--
-- Applied in two calls (the check, then the generated column and the rule), as
-- a constraint change with SET EXPRESSION in one call has timed out before.
-- Matches PRODUCT_CATEGORIES and CATEGORY_GROUPS in src/lib/catalogue/. Safe to
-- run twice.

alter table public.products drop constraint if exists products_category_check;
alter table public.products add constraint products_category_check check (category in (
  'base_prep', 'hydrocarbon', 'synthetic', 'liquid_glider', 'paste_glider', 'powder', 'fluorocarbon', 'top_coat',
  'hardwax', 'klister', 'binder', 'grip_spray', 'grip_tape', 'skin_care',
  'base_cleaner', 'wax_remover', 'fluoro_remover', 'skin_cleaner', 'citrus_solvent',
  'fibertex', 'fiberlene', 'cork', 'sandpaper', 'structure_insert'
));

alter table public.products
  alter column category_group set expression as (
    case
      when category in ('base_prep', 'hydrocarbon', 'synthetic', 'liquid_glider',
                        'paste_glider', 'powder', 'fluorocarbon', 'top_coat') then 'glide'
      when category in ('hardwax', 'klister', 'binder', 'grip_spray', 'grip_tape') then 'grip'
      when category in ('base_cleaner', 'wax_remover', 'fluoro_remover',
                        'skin_cleaner', 'skin_care', 'citrus_solvent') then 'solvent'
      else 'consumable'
    end
  );

insert into public.rules
  (technique, mode, layer_role, snow_temp_min_c, snow_temp_max_c, snow_types, snow_humidity_bands, product_category, weight, notes)
select null, 'recreational', 'temperature', null, null, '{}', '{}', 'fluorocarbon', 1, null
where not exists (
  select 1 from public.rules where mode = 'recreational' and layer_role = 'temperature' and product_category = 'fluorocarbon'
);

-- The planner's glide wax type can be Fluorocarbon too, so a saved plan may
-- carry it (recommendations.family, 20261250000000). A third call when applied.
alter table public.recommendations drop constraint if exists recommendations_family_check;
alter table public.recommendations add constraint recommendations_family_check
  check (family in ('any', 'hydrocarbon', 'synthetic', 'liquid_glider', 'paste_glider', 'powder', 'fluorocarbon'));
