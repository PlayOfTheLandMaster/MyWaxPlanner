-- Which columns a chart shows, and in what order, kept on the account (the
-- owner's request, 22 December 2026): the choice lived in each browser's own
-- storage, so Chrome and the installed app on one iPad each had their own.
-- Keyed by chart ("wax.historyChart", "wax.skiChart"), each
-- {"columns": [...], "order": [...]}; the app reads it through the chart's own
-- rules, which drop any key it does not know. The owner's existing "update own
-- profile" policy and column grant cover it.
alter table public.profiles
  add column if not exists chart_prefs jsonb not null default '{}'::jsonb;

alter table public.profiles
  add constraint profiles_chart_prefs_shape
  check (jsonb_typeof(chart_prefs) = 'object' and pg_column_size(chart_prefs) < 8192);
