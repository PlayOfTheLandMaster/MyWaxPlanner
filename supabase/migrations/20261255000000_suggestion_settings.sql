-- Suggestion settings (the enhancement batch, item 5): three switches on
-- Account → Your Preferences, saved per account. Each narrows what the
-- planner suggests; none changes the wax box itself.
--   hide_discontinued: waxes marked Discontinued are not suggested.
--   fluoro_free_only:  every plan refuses fluoro waxes, as race plans do.
--   other_brands:      the shared list's waxes to buy may come from any brand;
--                      off, only from brands already in the wax box.
-- The profiles policies already limit a row to its owner.
alter table public.profiles
  add column hide_discontinued boolean not null default false,
  add column fluoro_free_only boolean not null default false,
  add column other_brands boolean not null default true;
