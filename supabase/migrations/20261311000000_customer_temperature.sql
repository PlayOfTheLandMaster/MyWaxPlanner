-- A customer rating a shop's wax may give the air temperature themselves (the
-- owner's request, 30 December 2026): the shop does not know it, and Insights'
-- first chart needs it. It was dropped unless both the day and the place were
-- given. A figure with no snow beside it is the customer's own; a looked-up one
-- has both. Nothing already saved changes.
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
