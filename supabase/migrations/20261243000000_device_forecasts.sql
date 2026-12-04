-- Forecasts fetched by the skier's own device (the owner's choice of fix).
-- Open-Meteo kept refusing the app's requests from Vercel's shared servers
-- ("too many requests", 429), for hours at a time. When the server is refused,
-- the browser asks Open-Meteo itself (its own internet address, its own
-- allowance) and hands the answer to the server, which keeps it here for an
-- hour so every screen and save can use it.
--
-- Per account, never shared: the data came from a browser, so one skier's
-- copy is only ever used for that skier. place is "lat,lon,elevation" as the
-- request named it; past_days is how far back the copy reaches (the device
-- asks for two weeks, enough for a wax job recorded a few days later).

create table if not exists public.device_forecasts (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  place text not null check (length(place) <= 80),
  past_days smallint not null check (past_days between 0 and 92),
  data jsonb not null,
  fetched_at timestamptz not null default now(),
  primary key (user_id, place)
);

alter table public.device_forecasts enable row level security;

create policy "device_forecasts: own rows" on public.device_forecasts
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

grant select, insert, update, delete on public.device_forecasts to authenticated;
