-- Two wool roto brushes, as the shops describe them (the owner's research):
-- short hair (about 12 mm) loads and applies hard wax blocks, the job of
-- Swix's TS Turbo steps; long hair (about 20 mm) does the final polish after
-- a liquid glide or a block wax, at about 1,500-2,000 RPM.
--
-- The brush added in 20261230000000 becomes the short-hair one (its sub_type
-- 'wool' stays, so a skier who ticked it keeps it); the long-hair brush is
-- new. Safe to run twice.

update public.tools
set name = 'Roto brush, wool (short hair)'
where type = 'roto_brush' and sub_type = 'wool';

insert into public.tools (type, sub_type, size, name)
values ('roto_brush', 'wool_long', null, 'Roto brush, wool (long hair)')
on conflict (type, sub_type, size) do nothing;
