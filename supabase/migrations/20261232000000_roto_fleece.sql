-- The roto fleece, at the owner's request: like the long-hair wool roto, it
-- buffs a dried liquid glide into the base (Swix School's "Apply Swix HS
-- liquid glider using roto fleece"), so the engine treats the two alike.
-- Safe to run twice.

insert into public.tools (type, sub_type, size, name)
values ('roto_brush', 'fleece', null, 'Roto fleece')
on conflict (type, sub_type, size) do nothing;
