-- "Same as last time" on the planner's skis screen (the workflow review,
-- item 21). A saved plan kept its skis, technique and mode but not the glide
-- wax type chosen, so the last plan's four choices could not be filled back
-- in. Null on plans saved before this.
alter table public.recommendations
  add column if not exists family text
  check (family in ('any', 'hydrocarbon', 'synthetic', 'liquid_glider', 'paste_glider', 'powder'));
