-- An index for each foreign key the performance advisor found uncovered
-- (13 December 2026, "unindexed foreign keys", 18 of them). Without one,
-- deleting the row a key points at (an account, a skier, a trip, a session)
-- reads the whole referring table to find what points at it, and a join
-- along the key does the same.
--
-- An index covers a key only when its leading columns are the key's columns
-- in order, so the two-column keys (x, user_id) need (x, user_id) even where
-- an index on x alone exists (wax_sessions_trip, wax_sessions_carried_from_idx,
-- trip_skiers_skier, feedback_requests_session and _skier,
-- feedback_responses_session). Those older one-column indexes are left in
-- place on purpose: the owner asked that no index be dropped.
-- Plain CREATE INDEX (not CONCURRENTLY: a migration runs in a transaction);
-- the tables are small, so the brief lock is not noticed.

create index if not exists feedback_requests_session_user on public.feedback_requests (session_id, user_id);
create index if not exists feedback_requests_skier_user on public.feedback_requests (skier_id, user_id);
create index if not exists feedback_requests_user on public.feedback_requests (user_id);

create index if not exists feedback_responses_session_user on public.feedback_responses (session_id, user_id);
create index if not exists feedback_responses_skier_user on public.feedback_responses (skier_id, user_id);
create index if not exists feedback_responses_user on public.feedback_responses (user_id);

create index if not exists organization_staff_user on public.organization_staff (user_id);

create index if not exists recommendations_wax_box on public.recommendations (wax_box_id);

create index if not exists skier_organizations_skier_user on public.skier_organizations (skier_id, user_id);
create index if not exists skier_organizations_user on public.skier_organizations (user_id);

create index if not exists trip_skiers_skier_user on public.trip_skiers (skier_id, user_id);
create index if not exists trip_skiers_trip_user on public.trip_skiers (trip_id, user_id);
create index if not exists trip_skiers_user on public.trip_skiers (user_id);

create index if not exists trips_organization on public.trips (organization_id);
create index if not exists trips_venue on public.trips (venue_id);

create index if not exists wax_box_items_user on public.wax_box_items (user_id);

create index if not exists wax_sessions_carried_from_user on public.wax_sessions (carried_from, user_id);
create index if not exists wax_sessions_trip_user on public.wax_sessions (trip_id, user_id);
