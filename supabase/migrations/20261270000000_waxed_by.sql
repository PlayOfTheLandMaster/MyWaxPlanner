-- Quick entry's wax jobs grid (the owner's request, 10 December 2026): who
-- waxed the skis, as typed, for a trip where several people wax. Plain text,
-- not an account: the waxers are rarely users of the app. Optional; nothing
-- is changed on existing wax jobs. save_wax_session() does not know it, so
-- the grid sets it with an update after saving, as it does waxed_at.
alter table public.wax_sessions
  add column waxed_by text check (waxed_by is null or char_length(waxed_by) between 1 and 80);
