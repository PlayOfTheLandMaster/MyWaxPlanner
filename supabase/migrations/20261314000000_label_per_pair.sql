-- One label for each pair of skis, printed once (the owner's idea and yes, 31
-- December 2026): a scan shows that pair's latest wax job. Until now a label
-- was for one wax job and printed again at each waxing; those already printed
-- keep working, each on its own job. The page also says who waxed, as the
-- tech's first name and last initial (their request, the same day).

alter table public.ski_labels alter column session_id drop not null;
alter table public.ski_labels
  add column ski_id uuid unique,
  add constraint ski_labels_ski_fkey foreign key (ski_id, user_id) references public.skis (id, user_id) on delete cascade,
  -- A wax job's label (older ones, and a job that names no pair) or a pair's, never both.
  add constraint ski_labels_one_subject check (num_nonnulls(session_id, ski_id) = 1);
-- Not updatable: a printed label stays on its pair.
grant insert (ski_id) on public.ski_labels to authenticated;

-- A pair that changes hands keeps no label: its initials and its wax jobs are the last skier's.
create function public.drop_label_with_owner() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  delete from public.ski_labels where ski_id = new.id;
  return null;
end $$;
revoke all on function public.drop_label_with_owner() from public, anon, authenticated;
create trigger skis_label_owner after update of skier_id on public.skis
  for each row when (old.skier_id is distinct from new.skier_id) execute function public.drop_label_with_owner();

-- The wax job a label shows: its own, else the latest waxing of its pair. A
-- later day on the same wax is not a waxing, and one not finished has no waxed_at.
create function public.label_session(p_session uuid, p_ski uuid, p_user uuid) returns uuid
language sql stable security definer set search_path = '' as $$
  select coalesce(p_session, (
    select w.id from public.wax_sessions w
    where w.ski_id = p_ski and w.user_id = p_user and w.waxed_at is not null and w.carried_from is null
    order by w.waxed_at desc, w.created_at desc limit 1));
$$;
revoke all on function public.label_session(uuid, uuid, uuid) from public, anon, authenticated;

create or replace function public.label_view(p_code text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  l public.ski_labels;
  w public.wax_sessions;
  v_mine boolean;
  v_tech text[];
begin
  select * into l from public.ski_labels where code = p_code;
  if not found then return null; end if;
  select * into w from public.wax_sessions where id = public.label_session(l.session_id, l.ski_id, l.user_id);
  -- A pair whose wax jobs were all deleted.
  if not found then return null; end if;
  v_mine := coalesce(l.user_id = auth.uid(), false);
  -- "Fred S.", never the whole name, and only for a shop.
  if w.waxed_by not like '%@%' and exists (select 1 from public.account_plans a where a.user_id = w.user_id and a.shop) then
    v_tech := regexp_split_to_array(trim(w.waxed_by), '\s+');
  end if;
  return jsonb_build_object(
    'mine', v_mine,
    -- The shop's own way back to the job; nobody else is sent its id.
    'job', case when v_mine then w.id end,
    'wax_private', l.wax_private,
    'initials', l.initials,
    -- The pair waxed: its maker, model and Ski ID. Never its own name, which may hold a customer's.
    'ski', (select jsonb_build_object('brand', k.brand, 'model', k.model, 'code', k.code) from public.skis k where k.id = w.ski_id),
    'time_zone', l.time_zone,
    'waxed_at', w.waxed_at,
    'waxed_by', case when cardinality(v_tech) > 1 then v_tech[1] || ' ' || upper(left(v_tech[cardinality(v_tech)], 1)) || '.' else nullif(v_tech[1], '') end,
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

-- 20261311000000's label_rate(), for the wax job the label shows now.
create or replace function public.label_rate(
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
  select * into w from public.wax_sessions where id = public.label_session(l.session_id, l.ski_id, l.user_id) for update;
  if not found then return 'missing'; end if;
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

  -- The air may be the customer's own figure, so it needs no day or place; the snow is only ever looked up.
  insert into public.label_ratings (session_id, user_id, glide, grip, comment, skied_on, place, air_temp_c, snow_temp_c)
  values (w.id, w.user_id, p_glide, case when v_grip then p_grip end, nullif(left(trim(coalesce(p_comment, '')), 500), ''),
    p_skied_on, v_place, p_air, case when v_weather then p_snow end);
  -- It is the job's rating too, in place of any from before: the customer's is the one that counts.
  update public.wax_sessions
  set glide_rating = p_glide, grip_rating = case when v_grip then p_grip end
  where id = w.id;
  return 'saved';
end $$;
