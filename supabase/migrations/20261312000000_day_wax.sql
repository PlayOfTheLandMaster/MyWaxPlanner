-- Today's wax, for a shop (the owner's request, 30 December 2026): a shop uses
-- the same wax most of the day, so it is set once on Today and every wax job
-- started that day begins with it.
--
-- {"set_at": moment, "cleared": bool, "layers": [{"zone", "role", "wax"}]}, a
-- wax being a user_products row. Whether it is still today's is worked out from
-- set_at in the reader's own time zone, never stored, so nothing has to clear
-- it overnight and the last one is still there to use again. A wax since taken
-- out of the box is left out when it is read.
--
-- On the organization, not the device: every iPad in the shop shows the same,
-- and a club could have it later. The policies already on the table decide who
-- reads and changes it; the update grant is by column (20261291000000).
alter table public.organizations add column day_wax jsonb constraint organizations_day_wax_shape check (day_wax is null or (jsonb_typeof(day_wax) = 'object' and pg_column_size(day_wax) <= 2000));
grant update (day_wax) on public.organizations to authenticated;
