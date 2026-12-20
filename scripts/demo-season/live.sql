-- The demo season, built inside the database for one account: the same
-- skis, waxes and hidden patterns as gen.py, with Postgres's own random
-- numbers (seeded, so a rerun gives the same season). Made for the owner's
-- demonstration account on the live site (20 December 2026, the owner's
-- request); load.sh and gen.py remain the local copy.
--
-- Run in Supabase → SQL Editor after putting the account's email in demo_email.
-- It refuses to run on an account that already has skis or wax jobs.
do $$
declare
  demo_email text := 'demo@example.com';  -- the demonstration account's address
  u uuid;
  canmore uuid;
  poca uuid;
  ski jsonb := '{}';
  up jsonb := '{}';
  rng jsonb := '{
    "PS5 Turquoise":[-18,-10],"PS6 Blue":[-12,-6],"PS7 Violet":[-8,-2],"PS8 Red":[-4,4],"PS10 Yellow":[0,10],
    "Performance Hot Wax blue":[-30,-10],"High Performance Hot Wax universal":[-16,0],
    "Pace GW Polar Wax":[-25,-5],"Klaebo Speed Pro Universal":[-10,5],"Go Easy Warm Glide Wax":[-3,7],
    "Nordic GripWax X-Cold":[-30,-12],"N31 Green":[-20,-8],"PURE RACE Blue":[-20,-5],"N21 Blue":[-8,-2],
    "PURE RACE Violet":[-7,-2],"PURE RACE Silver":[-4,1],"N11 Yellow":[-2,2],
    "Nordic Klister red":[-8,2],"PURE RACE Violet Klister":[-6,2],"Nordic Klister yellow":[-2,10]}';
  quality jsonb := '{
    "PS5 Turquoise":0.2,"PS6 Blue":0.4,"PS7 Violet":0.5,"PS8 Red":0.1,"PS10 Yellow":-0.3,
    "Performance Hot Wax blue":0.0,"High Performance Hot Wax universal":-0.2,
    "Pace GW Polar Wax":0.6,"Klaebo Speed Pro Universal":0.3,"Go Easy Warm Glide Wax":-0.1,
    "Nordic GripWax X-Cold":0.1,"N31 Green":0.3,"PURE RACE Blue":0.6,"N21 Blue":0.0,
    "PURE RACE Violet":0.5,"PURE RACE Silver":0.2,"N11 Yellow":-0.2,
    "Nordic Klister red":0.0,"PURE RACE Violet Klister":0.4,"Nordic Klister yellow":-0.1}';
  lasts jsonb := '{"PS5 Turquoise":0.5,"Pace GW Polar Wax":0.4,"PS10 Yellow":-0.5,"Go Easy Warm Glide Wax":-0.4,
    "High Performance Hot Wax universal":-0.2,"N11 Yellow":-0.4,"PURE RACE Blue":0.3}';
  glides text[] := array['PS5 Turquoise','PS6 Blue','PS7 Violet','PS8 Red','PS10 Yellow','Performance Hot Wax blue',
    'High Performance Hot Wax universal','Pace GW Polar Wax','Klaebo Speed Pro Universal','Go Easy Warm Glide Wax'];
  grips text[] := array['Nordic GripWax X-Cold','N31 Green','PURE RACE Blue','N21 Blue','PURE RACE Violet','PURE RACE Silver',
    'N11 Yellow','Nordic Klister red','PURE RACE Violet Klister','Nordic Klister yellow'];
  klister text[] := array['Nordic Klister red','PURE RACE Violet Klister','Nordic Klister yellow'];
  r record;
  d date;
  days date[] := '{}';
  spell float8 := 0;
  skating boolean; away boolean; venue uuid; t float8; new_snow float8; snow text; snow_t float8; humid text; sky text;
  wind float8; track text; ft float8; k text; prev jsonb; carry boolean; glide text; grip text; names text[];
  carry_day int; g_fit float8; bonus float8; wear float8; glide_r int; grip_r int; kick text; lo float8; hi float8;
  k_fit float8; lasted int; km float8; speed float8; pace int; hours float8; race boolean; hr int; at timestamptz;
  fid uuid; aid uuid; sid uuid; last_wax jsonb := '{}'; tech text; n int;
begin
  perform setseed(0.20261219);
  select id into u from auth.users where lower(email) = lower(demo_email);
  if u is null then raise exception 'No account for %', demo_email; end if;
  if exists (select 1 from public.skis where user_id = u) or exists (select 1 from public.wax_sessions where user_id = u) then
    raise exception 'That account already has skis or wax jobs; nothing was changed';
  end if;
  select id into canmore from public.venues where user_id is null and name = 'Canmore Nordic Centre' limit 1;
  select id into poca from public.venues where user_id is null and name = 'Peter Lougheed (Pocaterra)' limit 1;

  update public.profiles set waxing_style = 'expert', waxes_for = 'own', home_venue_id = canmore where id = u;

  -- Skis.
  for r in select * from (values
      ('skate_cold','Cold skate','skate',null,'Fischer','Speedmax 3D Skate','Cold fine',186),
      ('skate_warm','Warm skate','skate',null,'Madshus','Redline 4.0 Skate','Universal warm',187),
      ('classic_wax','Classic waxable','classic','waxable','Salomon','S/Lab Classic','Classic cold',202),
      ('classic_skin','Classic skin','classic','skin','Atomic','Redster C9 Skintec','Universal',201)) as v(k,name,tech,cat,brand,model,grind,len)
  loop
    sid := gen_random_uuid();
    insert into public.skis (id, user_id, name, technique, category, brand, model, grind, length_cm)
    values (sid, u, r.name, r.tech::public.technique, r.cat::public.ski_category, r.brand, r.model, r.grind, r.len);
    ski := ski || jsonb_build_object(r.k, jsonb_build_object('id', sid, 'tech', r.tech));
  end loop;

  -- The wax box: shared waxes, by brand and name.
  for r in select * from (values
      ('Swix','PS5 Turquoise'),('Swix','PS6 Blue'),('Swix','PS7 Violet'),('Swix','PS8 Red'),('Swix','PS10 Yellow'),
      ('Toko','Performance Hot Wax blue'),('Toko','High Performance Hot Wax universal'),
      ('Vauhti','Pace GW Polar Wax'),('Vauhti','Klaebo Speed Pro Universal'),('Vauhti','Go Easy Warm Glide Wax'),
      ('Toko','Nordic GripWax X-Cold'),('Rex','N31 Green'),('Vauhti','PURE RACE Blue'),('Rex','N21 Blue'),
      ('Vauhti','PURE RACE Violet'),('Vauhti','PURE RACE Silver'),('Rex','N11 Yellow'),
      ('Toko','Nordic Klister red'),('Vauhti','PURE RACE Violet Klister'),('Toko','Nordic Klister yellow')) as v(brand,name)
  loop
    sid := gen_random_uuid();
    insert into public.user_products (id, user_id, product_id, amount_left)
    select sid, u, p.id, 'full'::public.amount_left from public.products p join public.brands b on b.id = p.brand_id
    where p.created_by is null and b.name = r.brand and p.name = r.name limit 1;
    get diagnostics n = row_count;
    if n = 0 then raise exception 'Shared wax not found: % %', r.brand, r.name; end if;
    up := up || jsonb_build_object(r.name, sid);
  end loop;

  -- Days: last season and the start of this one.
  d := date '2025-11-22';
  while d <= date '2026-03-29' loop
    if random() < 0.5 or (extract(isodow from d) >= 6 and random() < 0.75) then days := days || d; end if;
    d := d + 1;
  end loop;
  d := date '2026-11-28';
  while d <= date '2026-12-17' loop
    if random() < 0.45 then days := days || d; end if;
    d := d + 1;
  end loop;

  foreach d in array days loop
    spell := 0.7 * spell + 3.2 * sqrt(-2 * ln(1 - random())) * cos(2 * pi() * random());
    if random() < 0.07 then spell := spell + (case when random() < 0.5 then -9 else 9 end); end if;
    skating := random() < 0.52;
    away := (extract(isodow from d) >= 6 and random() < 0.75) or random() < 0.35;
    venue := case when not skating and away then poca else canmore end;
    -- Season curve: coldest mid-January, milder into March.
    n := d - make_date(case when extract(month from d) >= 7 then extract(year from d)::int else extract(year from d)::int - 1 end, 7, 1);
    t := 0.5 - 10 * cos((n - 200) / 365.0 * 2 * pi()) + 0.07 * (n - 200) + spell + (case when venue = poca then -2.5 else 0.8 end);
    t := greatest(-27, least(9, t));
    new_snow := case when random() < 0.35
      then greatest(0, (case when venue = poca then 2 else 0.5 end) + 5 * sqrt(-2 * ln(1 - random())) * cos(2 * pi() * random())) else 0 end;
    if new_snow >= 4 then snow := case when random() < 0.4 then 'falling' else 'fresh_set' end;
    elsif t > 0.5 then snow := 'wet';
    elsif venue = canmore and extract(month from d) in (11, 12) and extract(day from d) < 20 then snow := 'man_made';
    elsif t > -3 and random() < 0.5 then snow := 'transformed';
    elsif random() < 0.15 then snow := 'icy';
    else snow := case when t < -6 then 'fine_grained' else 'transformed' end;
    end if;
    snow_t := least(0, t - (0.5 + 2.5 * random()));
    humid := case when t > -1 then 'wet' when t < -10 then 'dry' else 'mid' end;
    sky := (array['sun','sun','partly_cloudy','overcast','snowing'])[1 + floor(random() * (case when new_snow > 0 then 5 else 4 end))::int];
    wind := round(abs(8 + 7 * sqrt(-2 * ln(1 - random())) * cos(2 * pi() * random()))::numeric, 1);
    track := case when snow = 'icy' or (snow = 'transformed' and random() < 0.3) then 'glazed'
      else (array['freshly_groomed','freshly_groomed','skied_in', case when t > -2 then 'soft' else 'freshly_groomed' end])[1 + floor(random() * 4)::int] end;
    ft := t + 1.6 * sqrt(-2 * ln(1 - random())) * cos(2 * pi() * random());

    if skating then
      k := case when ft < -6 or (ft < -3 and random() < 0.4) then 'skate_cold' else 'skate_warm' end;
      if random() < 0.3 then k := case when random() < 0.5 then 'skate_cold' else 'skate_warm' end; end if;
    elsif ((ft > -3 and ft < 3) or snow in ('transformed','icy','wet')) and random() < 0.6 or random() < 0.25 then k := 'classic_skin';
    else k := 'classic_wax';
    end if;
    tech := ski -> k ->> 'tech';

    prev := last_wax -> k;
    carry := prev is not null and d - (prev ->> 'day')::date <= 4 and (prev ->> 'carry_day')::int < 4 and random() < 0.3;

    -- The skier's choice: a wax whose range covers the forecast, usually.
    if carry then glide := prev ->> 'glide';
    else
      select x into glide from unnest(glides) x
      where (rng -> x ->> 0)::float8 <= ft and ft <= (rng -> x ->> 1)::float8
      order by ((rng -> x ->> 1)::float8 - (rng -> x ->> 0)::float8) + 6 * random() limit 1;
      if glide is null or random() < 0.25 then
        select x into glide from (select x from unnest(glides) x
          order by least(abs(ft - (rng -> x ->> 0)::float8), abs(ft - (rng -> x ->> 1)::float8)) limit 3) s order by random() limit 1;
      end if;
    end if;
    grip := null;
    if k = 'classic_wax' then
      if carry and prev ->> 'grip' is not null then grip := prev ->> 'grip';
      else
        if snow in ('transformed','icy','wet') or ft > -1 then names := klister;
        else select array_agg(x) into names from unnest(grips) x where not x = any(klister); end if;
        select x into grip from unnest(names) x
        where (rng -> x ->> 0)::float8 <= ft and ft <= (rng -> x ->> 1)::float8
        order by ((rng -> x ->> 1)::float8 - (rng -> x ->> 0)::float8) + 6 * random() limit 1;
        if grip is null or random() < 0.32 then
          select x into grip from (select x from unnest(names) x
            order by least(abs(ft - (rng -> x ->> 0)::float8), abs(ft - (rng -> x ->> 1)::float8)) limit 3) s order by random() limit 1;
        end if;
      end if;
    end if;

    carry_day := case when carry then (prev ->> 'carry_day')::int + 1 end;
    -- Ratings follow the hidden truth.
    lo := (rng -> glide ->> 0)::float8; hi := (rng -> glide ->> 1)::float8;
    g_fit := greatest(0, 1 - 0.25 * (case when snow_t + 2 between lo and hi then 0 else least(abs(snow_t + 2 - lo), abs(snow_t + 2 - hi)) end));
    bonus := case k when 'skate_cold' then case when t < -6 then 0.5 else -0.4 end when 'skate_warm' then case when t > -4 then 0.5 else -0.3 end else 0 end;
    wear := case when carry_day is not null then -0.6 * (carry_day - 1) else 0 end;
    glide_r := greatest(1, least(5, round(1.1 + 2.5 * g_fit + (quality ->> glide)::float8 + bonus + wear
      + (case when snow in ('dirty','man_made') then -0.4 else 0 end) + 0.7 * sqrt(-2 * ln(1 - random())) * cos(2 * pi() * random()))))::int;
    grip_r := null; kick := null;
    if k = 'classic_wax' then
      lo := (rng -> grip ->> 0)::float8; hi := (rng -> grip ->> 1)::float8;
      k_fit := greatest(0, 1 - 0.25 * (case when t between lo and hi then 0 else least(abs(t - lo), abs(t - hi)) end));
      grip_r := greatest(1, least(5, round(1.0 + 2.7 * k_fit + (quality ->> grip)::float8 + wear
        + 0.6 * sqrt(-2 * ln(1 - random())) * cos(2 * pi() * random()))))::int;
      kick := case when k_fit > 0.6 and random() < 0.85 then 'good' when t > (lo + hi) / 2 then 'slipping' else 'icing' end;
      if snow in ('falling','fresh_set') and t > -2 and random() < 0.5 then kick := 'icing'; grip_r := least(grip_r, 2); end if;
    elsif k = 'classic_skin' then
      grip_r := greatest(1, least(5, round(3.0 + (case when snow in ('transformed','icy','wet') then 0.8 when t < -8 then -0.5 else 0 end)
        + 0.5 * sqrt(-2 * ln(1 - random())) * cos(2 * pi() * random()))))::int;
      kick := case when grip_r >= 3 then 'good' else 'slipping' end;
    end if;
    lasted := greatest(1, least(5, round(3 + coalesce((lasts ->> glide)::float8, 0)
      + (case when snow in ('man_made','icy','transformed') then -0.8 else 0.3 end) + wear
      + 0.6 * sqrt(-2 * ln(1 - random())) * cos(2 * pi() * random()))))::int;
    km := round(((array[8,10,12,15,15,18,20,25,30])[1 + floor(random() * 9)::int] + (random() * 2 - 1))::numeric, 1);
    speed := (case when tech = 'skate' then 15.5 else 12.0 end) + 0.6 * (glide_r - 3) - (case when snow in ('falling','wet') then 0.8 else 0 end)
      + 0.7 * sqrt(-2 * ln(1 - random())) * cos(2 * pi() * random());
    pace := round(3600 / speed);
    hours := round((km * pace / 3600 + 0.05 + 0.25 * random())::numeric, 2);
    race := random() < 0.06 and not carry;
    hr := (array[9,10,10,11,13,14])[1 + floor(random() * 6)::int];
    at := (d + make_interval(hours => hr)) at time zone 'America/Edmonton';

    fid := gen_random_uuid(); aid := gen_random_uuid(); sid := gen_random_uuid();
    insert into public.conditions (id, user_id, venue_id, observed_at, source, air_temp_c, air_temp_min_c, air_temp_max_c,
      snow_temp_c, snow_temp_estimated, air_rh_pct, snow_type, new_snow_cm, sky, wind_kmh)
    values (fid, u, venue, at, 'forecast'::public.conditions_source, round(ft::numeric, 1), round((ft - 1 - 2 * random())::numeric, 1), round((ft + 1 + 2 * random())::numeric, 1),
      round(least(0, ft - 1.5)::numeric, 1), true,
      case humid when 'wet' then 85 + floor(random() * 14)::int when 'dry' then 40 + floor(random() * 26)::int else 60 + floor(random() * 26)::int end,
      snow, round(new_snow::numeric, 1), sky, wind);
    insert into public.conditions (id, user_id, venue_id, observed_at, source, air_temp_c, snow_temp_c, snow_temp_estimated, snow_type,
      snow_humidity_band, new_snow_cm, sky, wind_kmh, track)
    values (aid, u, venue, at, 'observed'::public.conditions_source, round(t::numeric, 1), round(snow_t::numeric, 1), false, snow, humid::public.humidity_band, round(new_snow::numeric, 1), sky, wind, track);
    insert into public.wax_sessions (id, user_id, occurred_at, status, technique, ski_id, mode, event_name, venue_id,
      forecast_conditions_id, actual_conditions_id, glide_rating, grip_rating, durability_rating, durability_km, durability_hours,
      kick_feel, waxed_at, done_at, carried_from, glide_track, grip_track, pace_s_per_km)
    values (sid, u, at, 'completed'::public.session_status, tech::public.technique, (ski -> k ->> 'id')::uuid, (case when race then 'race' else 'recreational' end)::public.wax_mode,
      case when race then (array['Canmore Loppet','Bow Valley Classic','Club time trial'])[1 + floor(random() * 3)::int] end,
      venue, fid, aid, glide_r, grip_r, lasted, km, hours, kick::public.kick_feel,
      case when carry then at - make_interval(days => d - (prev ->> 'day')::date) else at - interval '14 hours' end,
      at + make_interval(secs => hours * 3600), case when carry then (prev ->> 'root')::uuid end,
      (array[null,null,'in_track','out_of_track'])[1 + floor(random() * 4)::int],
      case when tech = 'classic' then (array[null,null,'in_track','out_of_track'])[1 + floor(random() * 4)::int] end,
      pace);
    insert into public.wax_session_layers (user_id, session_id, zone, position, layer_role, product_id, user_product_id, method, iron_temp_c)
    select u, sid, 'glide'::public.wax_zone, 1, 'temperature', p.product_id, p.id, 'iron', case when (rng -> glide ->> 1)::float8 <= -6 then 130 else 120 end
    from public.user_products p where p.id = (up ->> glide)::uuid;
    if k = 'classic_wax' then
      insert into public.wax_session_layers (user_id, session_id, zone, position, layer_role, product_id, user_product_id, method, iron_temp_c)
      select u, sid, 'grip'::public.wax_zone, 1, 'kick', p.product_id, p.id, case when grip = any(klister) then 'rub_on' else 'cork' end, null
      from public.user_products p where p.id = (up ->> grip)::uuid;
    end if;
    if carry then
      last_wax := jsonb_set(last_wax, array[k], prev || jsonb_build_object('carry_day', carry_day, 'day', d));
    else
      last_wax := last_wax || jsonb_build_object(k, jsonb_build_object('day', d, 'root', sid, 'carry_day', 1, 'glide', glide, 'grip', grip));
    end if;
  end loop;
  raise notice '% wax jobs', array_length(days, 1);
end $$;
