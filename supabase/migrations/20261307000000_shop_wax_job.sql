-- A shop's wax job (step 2 of shop accounts; the owner's request, 29 December
-- 2026). A shop does not know where or when its customers will ski, so it may
-- note the air temperature the wax is for, and whether the skis were kept in
-- the hot box (warm storage after waxing, at least 24 hours). Both are shown
-- on the label's page, so label_view() sends them; its other columns are as
-- 20261302000000 made them, and the shop's own numbers stay out of it.
alter table public.wax_sessions
  add column expected_temp_c numeric(4,1) check (expected_temp_c between -40 and 15),
  add column hot_box boolean not null default false;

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
