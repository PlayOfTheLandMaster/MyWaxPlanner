-- History's chart gains a Strava column (the owner's request, 12 December
-- 2026): the list view gains strava_url. A view can only gain columns at its
-- end, so it goes after grip_track. Everything else is the live definition
-- as it stood (20261262000000's fluoro_free included), copied from
-- pg_get_viewdef rather than from an older migration.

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
    s.carry_day,
    s.glide_track,
    s.grip_track,
    s.strava_url
   FROM wax_sessions s
     LEFT JOIN skiers sk ON sk.id = s.skier_id
     LEFT JOIN skis k ON k.id = s.ski_id
     LEFT JOIN venues v ON v.id = s.venue_id
     LEFT JOIN conditions a ON a.id = s.actual_conditions_id
     LEFT JOIN LATERAL ( SELECT array_agg(DISTINCT l.product_id) FILTER (WHERE l.product_id IS NOT NULL) AS product_ids,
            array_agg(DISTINCT b.name) FILTER (WHERE b.name IS NOT NULL) AS brand_names,
            string_agg(COALESCE((b.name || ' '::text) || p.name, l.custom_product), ' · '::text ORDER BY l.zone, l."position") AS waxes,
            bool_and(p.fluoro_status IS NULL OR (p.fluoro_status = ANY (ARRAY['fluoro_free'::fluoro_status, 'not_applicable'::fluoro_status]))) AS fluoro_free
           FROM wax_session_layers l
             LEFT JOIN products p ON p.id = l.product_id
             LEFT JOIN brands b ON b.id = p.brand_id
          WHERE l.session_id = s.id) lp ON true;
