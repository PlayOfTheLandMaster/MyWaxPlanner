-- Security audit, December 2026: two tables created after 20261201000000
-- (signup_invites, device_forecasts) again picked up hosted Supabase's default
-- full grant to anon, the signed-out role. Row Level Security has no anon
-- policy on either, so no row was ever readable; this closes the door anyway,
-- as 20261201000000 did for the tables before them.

revoke all on public.signup_invites from anon;
revoke all on public.device_forecasts from anon;
