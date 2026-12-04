-- Skiing on a wax job again, on a later day, without re-waxing (the owner's
-- idea): each such day is its own session, with that day's conditions and
-- rating, linked to the wax job it carries on from.
--
--   carried_from: the original wax job (the first day), whichever later day
--                 the skier started from; null for a freshly waxed session.
--   carry_day:    2 for the second day on the wax, 3 for the third, …
--
-- Insights shows these days apart from freshly waxed ones (how a wax held up
-- over the days), and the app's suggestions leave them out of a wax's past
-- ratings, so a tired third day does not count against a wax that is great
-- when fresh. Both read them through wax_session_list, so the view gains the
-- two columns at its end (create or replace may only add columns there).

alter table public.wax_sessions
  add column if not exists carried_from uuid,
  add column if not exists carry_day smallint check (carry_day >= 2);

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'wax_sessions_carried_from_fkey') then
    alter table public.wax_sessions
      add constraint wax_sessions_carried_from_fkey
      foreign key (carried_from, user_id) references public.wax_sessions (id, user_id)
      on delete set null (carried_from);
  end if;
end $$;

create index if not exists wax_sessions_carried_from_idx on public.wax_sessions (carried_from) where carried_from is not null;

create or replace view public.wax_session_list with (security_invoker = true) as
 SELECT s.id,
    s.user_id,
    s.occurred_at,
    s.status,
    s.technique,
    s.mode,
    s.ski_id,
    k.name AS ski_name,
    s.venue_id,
    COALESCE(v.name, s.venue_label) AS venue_name,
    s.event_name,
    s.glide_rating,
    s.grip_rating,
    s.durability_rating,
    s.kick_feel,
    a.air_temp_c,
    a.snow_temp_c,
    a.air_humidity_band,
    a.snow_humidity_band,
    a.snow_type,
    COALESCE(lp.product_ids, '{}'::uuid[]) AS product_ids,
    COALESCE(lp.brand_names, '{}'::text[]) AS brand_names,
    COALESCE(lp.waxes, ''::text) AS waxes,
    COALESCE(lp.fluoro_free, true) AS fluoro_free,
    lower(concat_ws(' '::text, s.event_name, s.notes, s.finish_notes, k.name, COALESCE(v.name, s.venue_label), lp.waxes, sk.name)) AS search_text,
    s.skier_id,
    sk.name AS skier_name,
    s.carried_from,
    s.carry_day
   FROM wax_sessions s
     LEFT JOIN skiers sk ON sk.id = s.skier_id
     LEFT JOIN skis k ON k.id = s.ski_id
     LEFT JOIN venues v ON v.id = s.venue_id
     LEFT JOIN conditions a ON a.id = s.actual_conditions_id
     LEFT JOIN LATERAL ( SELECT array_agg(DISTINCT l.product_id) FILTER (WHERE l.product_id IS NOT NULL) AS product_ids,
            array_agg(DISTINCT b.name) FILTER (WHERE b.name IS NOT NULL) AS brand_names,
            string_agg(COALESCE((b.name || ' '::text) || p.name, l.custom_product), ' · '::text ORDER BY l.zone, l."position") AS waxes,
            bool_and(p.fluoro_status IS NULL OR p.fluoro_status = 'fluoro_free'::fluoro_status) AS fluoro_free
           FROM wax_session_layers l
             LEFT JOIN products p ON p.id = l.product_id
             LEFT JOIN brands b ON b.id = p.brand_id
          WHERE l.session_id = s.id) lp ON true;
