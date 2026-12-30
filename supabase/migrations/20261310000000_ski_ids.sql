-- The Ski ID (the owner's request, 30 December 2026): every pair in every account
-- has its own short code, made here, never chosen, never changed and never given
-- out again, even once the pair is deleted. Six of 30 letters and digits, without
-- those that look alike (0 O, 1 I L, U); shown as K7M-4QX.

-- Every code ever given out, so a deleted pair's is not used again. It holds
-- nothing else, and no user can read or write it.
create table public.ski_codes (
  code text primary key check (code ~ '^[2-9A-HJKMNP-TV-Z]{6}$')
);
alter table public.ski_codes enable row level security;
revoke all on public.ski_codes from anon, authenticated;

create function public.new_ski_code() returns text
language plpgsql volatile security definer set search_path = '' as $$
declare
  letters constant text := '23456789ABCDEFGHJKMNPQRSTVWXYZ';
  bytes bytea;
  made text;
begin
  loop
    bytes := extensions.gen_random_bytes(6);
    select string_agg(substr(letters, 1 + get_byte(bytes, n) % 30, 1), '') into made from generate_series(0, 5) n;
    insert into public.ski_codes (code) values (made) on conflict do nothing;
    if found then return made; end if;
  end loop;
end $$;
revoke all on function public.new_ski_code() from public, anon, authenticated;

-- The default gives the pairs already here theirs; from then on the trigger does.
alter table public.skis add column code text not null default public.new_ski_code();
alter table public.skis alter column code drop default;
alter table public.skis add constraint skis_code_key unique (code);

create function public.set_ski_code() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    new.code := public.new_ski_code();
  elsif new.code is distinct from old.code then
    raise exception 'A Ski ID never changes.';
  end if;
  return new;
end $$;
revoke all on function public.set_ski_code() from public, anon, authenticated;
create trigger skis_code before insert or update on public.skis for each row execute function public.set_ski_code();

-- The label's page names the pair.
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
    -- The pair waxed: its maker, model and Ski ID. Never its own name, which may hold a customer's.
    'ski', (select jsonb_build_object('brand', k.brand, 'model', k.model, 'code', k.code) from public.skis k where k.id = w.ski_id),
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
