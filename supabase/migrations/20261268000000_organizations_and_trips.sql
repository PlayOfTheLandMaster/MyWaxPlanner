-- Organizations (clubs, teams, shops, schools) and trips (trips and races),
-- the owner's request of 10 December 2026, Part 1.
--
-- An organization belongs to the account that made it. A skier may be in
-- several, with an optional role and group label ("U16") in each. A trip is
-- a trip or a race with dates, a venue and the skiers on it; a wax job may
-- belong to one trip.
--
-- Sharing later: every rule about an organization goes through one check,
-- can_use_organization(). Sharing a club with other accounts will add an
-- organization_accounts table (organization, account, role) and widen that
-- check to it, plus one rule letting an account read a skier who is in an
-- organization it shares. Skiers, trips and wax jobs stay owned by whoever
-- made them, so nothing here needs to move. A membership row's user_id is
-- the skier's owner, not the organization's, for the same reason.

create table public.organizations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (length(trim(name)) between 1 and 80),
  kind text not null default 'club' check (kind in ('club', 'team', 'shop', 'school', 'other')),
  city text check (length(city) <= 80),
  contact_name text check (length(contact_name) <= 80),
  contact_email text check (length(contact_email) <= 254),
  contact_phone text check (length(contact_phone) <= 40),
  notes text check (length(notes) <= 1000),
  -- Archived, not deleted: past trips and memberships keep their name.
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
-- "Nordic Club" beside "nordic club" would read as one club twice.
create unique index organizations_user_name on public.organizations (user_id, lower(trim(name)));

create trigger set_updated_at before update on public.organizations
  for each row execute function public.set_updated_at();

-- The one door every organization rule goes through (see the top).
-- Security definer so a policy on another table, or on organizations
-- itself, can ask without the question going round in a circle.
create function public.can_use_organization(org uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.organizations o where o.id = org and o.user_id = (select auth.uid()));
$$;
revoke execute on function public.can_use_organization(uuid) from public, anon;
grant execute on function public.can_use_organization(uuid) to authenticated;

alter table public.organizations enable row level security;
-- The owner test first: insert ... returning reads the new row through this
-- policy before the helper's snapshot can see it.
create policy "organizations: read" on public.organizations
  for select to authenticated using (user_id = (select auth.uid()) or public.can_use_organization(id));
create policy "organizations: add own" on public.organizations
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy "organizations: change" on public.organizations
  for update to authenticated
  using (public.can_use_organization(id)) with check (public.can_use_organization(id));

grant select, insert on public.organizations to authenticated;
-- Every column but the owner may change, so an update can never hand an
-- organization to someone else. No delete: an organization is archived.
grant update (name, kind, city, contact_name, contact_email, contact_phone, notes, archived_at) on public.organizations to authenticated;
grant all on public.organizations to service_role;
-- Hosted Supabase grants anon everything on a new table (20261244000000).
revoke all on public.organizations from anon;

create table public.skier_organizations (
  skier_id uuid not null,
  organization_id uuid not null references public.organizations (id) on delete cascade,
  -- The skier's owner (see the top).
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  role text check (role in ('athlete', 'coach', 'parent', 'other')),
  group_label text check (length(trim(group_label)) between 1 and 40),
  created_at timestamptz not null default now(),
  primary key (skier_id, organization_id),
  foreign key (skier_id, user_id) references public.skiers (id, user_id) on delete cascade
);
create index skier_organizations_org on public.skier_organizations (organization_id);

alter table public.skier_organizations enable row level security;
-- Only your own skier, and only into an organization you may use.
create policy "skier_organizations: own skiers" on public.skier_organizations
  for all to authenticated
  using (user_id = (select auth.uid()) and public.can_use_organization(organization_id))
  with check (user_id = (select auth.uid()) and public.can_use_organization(organization_id));

grant select, insert, update, delete on public.skier_organizations to authenticated;
grant all on public.skier_organizations to service_role;
revoke all on public.skier_organizations from anon;

create table public.trips (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (length(trim(name)) between 1 and 80),
  kind text not null default 'trip' check (kind in ('trip', 'race')),
  starts_on date not null,
  ends_on date,
  venue_id uuid references public.venues (id) on delete set null,
  organization_id uuid references public.organizations (id) on delete set null,
  notes text check (length(notes) <= 1000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, user_id),
  check (ends_on is null or ends_on >= starts_on)
);
create index trips_user_start on public.trips (user_id, starts_on desc);

create trigger set_updated_at before update on public.trips
  for each row execute function public.set_updated_at();

alter table public.trips enable row level security;
create policy "trips: own rows" on public.trips
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (
    user_id = (select auth.uid())
    and (organization_id is null or public.can_use_organization(organization_id))
  );

grant select, insert, update, delete on public.trips to authenticated;
grant all on public.trips to service_role;
revoke all on public.trips from anon;

create table public.trip_skiers (
  trip_id uuid not null,
  skier_id uuid not null,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (trip_id, skier_id),
  -- Both foreign keys carry user_id: a trip of yours, a skier of yours.
  foreign key (trip_id, user_id) references public.trips (id, user_id) on delete cascade,
  foreign key (skier_id, user_id) references public.skiers (id, user_id) on delete cascade
);
create index trip_skiers_skier on public.trip_skiers (skier_id);

alter table public.trip_skiers enable row level security;
create policy "trip_skiers: own rows" on public.trip_skiers
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

grant select, insert, update, delete on public.trip_skiers to authenticated;
grant all on public.trip_skiers to service_role;
revoke all on public.trip_skiers from anon;

-- A wax job may belong to one trip. Deleting the trip keeps the wax job.
alter table public.wax_sessions add column trip_id uuid;
alter table public.wax_sessions
  add constraint wax_sessions_trip_fkey foreign key (trip_id, user_id)
  references public.trips (id, user_id) on delete set null (trip_id);
create index wax_sessions_trip on public.wax_sessions (trip_id);
