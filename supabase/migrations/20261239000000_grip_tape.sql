-- A "Grip tape" type, in the Grip group, and Swix's Nordic Grip Tape for XC
-- Skis in the shared catalogue, at the owner's request (the owner has one).
--
-- Grip tape is stuck in the kick zone and stays for many outings, so it is not
-- a wax the planner should pick each day: no rule names grip_tape, and the
-- engine chooses only categories a rule names, so it is never suggested. It
-- can be kept in the wax box, found under Grip in Add a wax, and chosen as a
-- grip layer in a wax job.
--
-- The tape: from a photo of the owner's package (28 November 2026), which
-- prints "Nordic · Grip tape for XC skis" in four languages and no
-- temperature range on the front; the shop's sticker reads "SWN10, Tape 5M".
-- The owner gave the range from the package, +5 to -15 °C, stored as Swix's
-- air range like its other waxes. Name as printed; fluoro 'unknown' (the
-- package does not say); form 'roll'.
--
-- Two calls when applied (the check, then the generated column), as a
-- constraint change with SET EXPRESSION in one call has timed out before.
-- Matches CATEGORY_GROUPS in src/lib/catalogue/labels.ts. Safe to run twice.

alter table public.products drop constraint if exists products_category_check;
alter table public.products add constraint products_category_check check (category in (
  'base_prep', 'hydrocarbon', 'synthetic', 'liquid_glider', 'paste_glider', 'powder', 'top_coat',
  'hardwax', 'klister', 'binder', 'grip_spray', 'grip_tape', 'skin_care',
  'base_cleaner', 'wax_remover', 'fluoro_remover', 'skin_cleaner', 'citrus_solvent',
  'fibertex', 'fiberlene', 'cork', 'sandpaper', 'structure_insert'
));

alter table public.products
  alter column category_group set expression as (
    case
      when category in ('base_prep', 'hydrocarbon', 'synthetic', 'liquid_glider',
                        'paste_glider', 'powder', 'top_coat') then 'glide'
      when category in ('hardwax', 'klister', 'binder', 'grip_spray', 'grip_tape') then 'grip'
      when category in ('base_cleaner', 'wax_remover', 'fluoro_remover',
                        'skin_cleaner', 'skin_care', 'citrus_solvent') then 'solvent'
      else 'consumable'
    end
  );

insert into public.products (
  brand_id, created_by, name, category, form, published_temp_min_c, published_temp_max_c,
  snow_types, humidity_bands, fluoro_status, layer_roles, active
)
select b.id, null, 'Nordic Grip Tape for XC Skis', 'grip_tape', 'roll', -15, 5,
  '{}'::text[], '{}'::public.humidity_band[], 'unknown'::public.fluoro_status, '{kick}'::text[], true
from public.brands b
where b.name = 'Swix' and b.created_by is null
  and not exists (
    select 1 from public.products p
    where p.brand_id = b.id and p.created_by is null and lower(p.name) = lower('Nordic Grip Tape for XC Skis')
  );
