-- Ski labels, step 1: the page behind the QR code on a shop's label (the
-- owner's idea of 29 December 2026; the rules are in CLAUDE.md, Ski stickers).
--
-- A label is one row for one wax job. Its code is random and is the whole
-- guard: whoever has the ski can read the page. The page reads no table, only
-- label_view(), which gives the shop, the skier's initials, the waxes and the
-- conditions the wax was chosen for, and nothing else about the skier. A
-- private wax is left out here, not hidden on the screen, unless the account
-- that made the label is the one asking.
--
-- Only an admin can make one for now: the owner tries it before shops do.

-- The shop's own website, shown on the page.
alter table public.organizations
  add column website text check (website is null or (char_length(website) <= 200 and website ~ '^https?://[^\s"<>]+$'));
grant update (website) on public.organizations to authenticated;

create table public.ski_labels (
  -- 64 random bits as 11 URL-safe characters. No longer: the link must stay
  -- within the size of QR code whose dots still print on a 25 mm label.
  code text primary key
    default translate(rtrim(encode(extensions.gen_random_bytes(8), 'base64'), '='), '+/', '-_')
    check (code ~ '^[A-Za-z0-9_-]{11}$'),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  -- One label a wax job; a new waxing is a new job and a new label.
  session_id uuid not null unique,
  organization_id uuid not null references public.organizations (id) on delete cascade,
  -- "A.S.": initials, never a name.
  initials text not null check (char_length(initials) between 2 and 6 and initials ~ '^([^\s.]\.){1,3}$'),
  wax_private boolean not null default false,
  -- The maker's own zone, so a stranger's phone (or the server, in UTC) shows the shop's day.
  time_zone text not null default 'UTC' check (char_length(time_zone) between 1 and 64),
  created_at timestamptz not null default now(),
  foreign key (session_id, user_id) references public.wax_sessions (id, user_id) on delete cascade
);
create index ski_labels_user on public.ski_labels (user_id);
create index ski_labels_organization on public.ski_labels (organization_id);

alter table public.ski_labels enable row level security;
create policy "ski_labels: read own" on public.ski_labels
  for select to authenticated using (user_id = (select auth.uid()));
create policy "ski_labels: admins add own" on public.ski_labels
  for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and public.can_use_organization(organization_id)
    and exists (select 1 from public.app_admins a where a.user_id = (select auth.uid()))
  );
create policy "ski_labels: change own" on public.ski_labels
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()) and public.can_use_organization(organization_id));
create policy "ski_labels: delete own" on public.ski_labels
  for delete to authenticated using (user_id = (select auth.uid()));

revoke all on public.ski_labels from anon, authenticated;
grant select, delete on public.ski_labels to authenticated;
-- Column by column: nobody chooses a code, and a label stays on its wax job.
grant insert (session_id, organization_id, initials, wax_private, time_zone) on public.ski_labels to authenticated;
grant update (organization_id, initials, wax_private) on public.ski_labels to authenticated;
grant all on public.ski_labels to service_role;

-- An account whose trial or plan has ended adds nothing new.
create trigger zz_enforce_plan before insert on public.ski_labels
  for each row execute function public.enforce_plan();

-- What the page shows, or null for a code that does not exist.
create function public.label_view(p_code text) returns jsonb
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
revoke all on function public.label_view(text) from public;
grant execute on function public.label_view(text) to anon, authenticated;
