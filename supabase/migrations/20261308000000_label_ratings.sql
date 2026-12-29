-- The customer's rating (step 3 of shop accounts; the owner's request, 29
-- December 2026). Whoever scans a shop's ski label may rate the first day on
-- that wax, with no account: glide, and grip when there is grip wax. They may
-- say when and where they skied, and the app adds that day's weather.
--
-- Once for each wax job and never changed. The row belongs to the wax job, not
-- the label, so making the label again does not open it again. Nobody, the shop
-- included, may add, change or delete one: it arrives through label_rate() and
-- goes only with its wax job. The code is the whole guard, as for the page:
-- whoever has the ski can answer.
create table public.label_ratings (
  session_id uuid primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  glide smallint not null check (glide between 1 and 5),
  grip smallint check (grip between 1 and 5),
  comment text check (char_length(comment) <= 500),
  skied_on date,
  place text check (char_length(place) between 1 and 120),
  -- That day's weather at that place, about noon. Only ever with a day and a place.
  air_temp_c numeric(4,1) check (air_temp_c between -60 and 40),
  snow_temp_c numeric(4,1) check (snow_temp_c between -60 and 0),
  created_at timestamptz not null default now(),
  foreign key (session_id, user_id) references public.wax_sessions (id, user_id) on delete cascade
);
create index label_ratings_user on public.label_ratings (user_id);

alter table public.label_ratings enable row level security;
create policy "label_ratings: read own" on public.label_ratings
  for select to authenticated using (user_id = (select auth.uid()));
revoke all on public.label_ratings from anon, authenticated;
grant select on public.label_ratings to authenticated;
grant all on public.label_ratings to service_role;

-- 'done' once rated, 'open' when a customer may rate, else 'off': only a shop's
-- jobs are rated this way, as anyone else rates their own.
create function public.label_rating_state(p_session uuid) returns text
language sql stable security definer set search_path = '' as $$
  select case
    when exists (select 1 from public.label_ratings r where r.session_id = p_session) then 'done'
    when exists (select 1 from public.wax_sessions w join public.account_plans a on a.user_id = w.user_id
                 where w.id = p_session and a.shop and w.waxed_at is not null) then 'open'
    else 'off' end;
$$;
revoke all on function public.label_rating_state(uuid) from public, anon, authenticated;

create function public.label_rate(
  p_code text, p_glide smallint, p_grip smallint, p_comment text,
  p_skied_on date, p_place text, p_air numeric, p_snow numeric
) returns text
language plpgsql volatile security definer set search_path = '' as $$
declare
  l public.ski_labels;
  w public.wax_sessions;
  v_state text;
  v_grip boolean;
  v_place text := nullif(left(trim(coalesce(p_place, '')), 120), '');
  v_weather boolean := p_skied_on is not null and nullif(trim(coalesce(p_place, '')), '') is not null;
begin
  select * into l from public.ski_labels where code = p_code;
  if not found then return 'missing'; end if;
  -- Locked, so two people sending at once cannot both be first.
  select * into w from public.wax_sessions where id = l.session_id for update;
  -- The rating is the customer's, never the shop's own.
  if l.user_id = auth.uid() then return 'own'; end if;
  v_state := public.label_rating_state(w.id);
  if v_state <> 'open' then return v_state; end if;
  v_grip := public.feedback_has_grip(w.id);
  if p_glide is null or p_glide not between 1 and 5 then return 'invalid'; end if;
  if v_grip and (p_grip is null or p_grip not between 1 and 5) then return 'invalid'; end if;
  -- A day's room each way for time zones; the page checks it exactly.
  if p_skied_on not between w.waxed_at::date - 1 and now()::date + 1 then return 'day'; end if;
  if p_air not between -60 and 40 or p_snow not between -60 and 0 then return 'invalid'; end if;

  insert into public.label_ratings (session_id, user_id, glide, grip, comment, skied_on, place, air_temp_c, snow_temp_c)
  values (w.id, w.user_id, p_glide, case when v_grip then p_grip end, nullif(left(trim(coalesce(p_comment, '')), 500), ''),
    p_skied_on, v_place, case when v_weather then p_air end, case when v_weather then p_snow end);
  -- It is the job's rating too, unless the job has one from before.
  update public.wax_sessions
  set glide_rating = p_glide, grip_rating = case when v_grip then p_grip end
  where id = w.id and glide_rating is null and grip_rating is null;
  return 'saved';
end $$;
revoke all on function public.label_rate(text, smallint, smallint, text, date, text, numeric, numeric) from public;
grant execute on function public.label_rate(text, smallint, smallint, text, date, text, numeric, numeric) to anon, authenticated;

-- As 20261307000000 made it, with the rating's state and whether to ask Grip.
create or replace function public.label_view(p_code text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  l public.ski_labels;
  w public.wax_sessions;
  v_mine boolean;
begin
  select * into l from public.ski_labels where code = p_code;
  if not found then return null; end if;
  select * into w from public.wax_sessions where id = l.session_id;
  v_mine := coalesce(l.user_id = auth.uid(), false);
  return jsonb_build_object(
    'mine', v_mine,
    'wax_private', l.wax_private,
    'initials', l.initials,
    'time_zone', l.time_zone,
    'waxed_at', w.waxed_at,
    -- What a shop may note instead of a day and a place: both optional.
    'expected_temp_c', w.expected_temp_c,
    'hot_box', w.hot_box,
    -- Whether the customer may rate the first day, and whether to ask about grip. Never the answer itself.
    'rating', public.label_rating_state(w.id),
    'asks_grip', public.feedback_has_grip(w.id),
    -- Waxed for a day not chosen yet: no day, place or conditions to show.
    'ski_day', case when w.awaiting_ski then null else w.occurred_at end,
    'venue', case when w.awaiting_ski then null else coalesce((select v.name from public.venues v where v.id = w.venue_id), w.venue_label) end,
    'shop', (select jsonb_build_object('name', o.name, 'website', o.website, 'logo_path', o.logo_path)
             from public.organizations o where o.id = l.organization_id),
    -- The conditions saved with the wax job, never what was measured afterwards.
    'conditions', case when w.awaiting_ski then null else (
      select jsonb_build_object('air_temp_c', c.air_temp_c, 'snow_temp_c', c.snow_temp_c, 'snow_temp_estimated', c.snow_temp_estimated,
        'snow_type', c.snow_type, 'snow_humidity_band', c.snow_humidity_band)
      from public.conditions c where c.id = w.forecast_conditions_id) end,
    'layers', case when l.wax_private and not v_mine then null else coalesce((
      select jsonb_agg(jsonb_build_object('zone', y.zone, 'position', y.position, 'layer_role', y.layer_role,
          'wax', coalesce(nullif(concat_ws(' ', b.name, p.name), ''), y.custom_product)) order by y.zone, y.position)
      from public.wax_session_layers y
      left join public.products p on p.id = y.product_id
      left join public.brands b on b.id = p.brand_id
      where y.session_id = w.id), '[]'::jsonb) end
  );
end $$;
