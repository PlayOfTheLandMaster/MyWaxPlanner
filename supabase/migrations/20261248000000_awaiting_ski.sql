-- A wax job recorded before it is skied (the owner's request: skis waxed on
-- 1 December for a day not yet known). While true, occurred_at and waxed_at
-- are the waxing, and the session has no venue or forecast; "Skiing on it
-- today" sets the day, venue and forecast and clears it.
alter table public.wax_sessions
  add column awaiting_ski boolean not null default false;

comment on column public.wax_sessions.awaiting_ski is 'Waxed, not skied yet: no venue or conditions until Skiing on it today.';
