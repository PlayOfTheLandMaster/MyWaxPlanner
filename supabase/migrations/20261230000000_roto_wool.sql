-- The wool roto brush, and the waxes made to go on with it (the owner's
-- request, from Swix's own instructions for its TST series):
--   "Start by applying the wax to the Roto brush. This is done by touching
--    the rotating wool brush with the wax for a few seconds. The recommended
--    speed of the drill is approximately 1500 RPM. Apply the Roto brush to
--    the ski base using light pressure (approximately 1500 RPM), working with
--    back and forth motions from the tip of the ski all the way to the back.
--    Repeat these steps twice." No waxing iron.
--
-- products.roto_wool marks a wax its maker makes for roto wool; the engine
-- then writes those steps instead of ironing, for a skier who owns the brush.
-- Set on Swix's TS Turbo blocks (TS5, TS6, TS8, TS10), which 20261125000000
-- already noted as "for roto wool". Safe to run twice.

alter table public.products
  add column if not exists roto_wool boolean not null default false;

update public.products p
set roto_wool = true
from public.brands b
where p.brand_id = b.id
  and b.name = 'Swix' and b.created_by is null
  and p.created_by is null
  and p.name in ('TS5 Turbo Turquoise', 'TS6 Turbo Blue', 'TS8 Turbo Red', 'TS10 Turbo Yellow');

insert into public.tools (type, sub_type, size, name)
values ('roto_brush', 'wool', null, 'Roto brush, wool')
on conflict (type, sub_type, size) do nothing;
