-- A session's Strava activity, as a link (the owner's request, 12 December
-- 2026). Optional: asked on the rating card ("How did it go?") and changed
-- later on a finished session's page. The app never reads the activity; the
-- link only opens it in Strava. Null means none.
--
-- The check repeats `readStravaLink` (src/lib/history/strava.ts): https only,
-- and only Strava's own hosts, so the "View on Strava" button can never
-- open another site even if a row is written around the app.

alter table public.wax_sessions
  add column if not exists strava_url text
    check (
      strava_url is null
      or (char_length(strava_url) <= 500 and strava_url ~ '^https://(www\.strava\.com|strava\.com|strava\.app\.link)/')
    );
