-- Pace as Strava shows it (the owner's request, 12 December 2026), typed on
-- the rating card beside the distance and time (km and hours lasted).
-- Stored as seconds per km whichever way it was typed (min/km or km/h);
-- 60 to 3600 is 1:00 to 60:00 per km, as readPace (src/lib/history/pace.ts)
-- checks. Never worked out from distance and time: a skier stops, so that
-- pace is slower than the real one. Null means not typed.

alter table public.wax_sessions
  add column if not exists pace_s_per_km numeric(6, 1)
    check (pace_s_per_km is null or pace_s_per_km between 60 and 3600);
