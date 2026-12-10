-- Staff (the owner's request, 10 December 2026): people who wax for an
-- organization but are not its skiers (a wax tech, a coach who does not
-- ski, a shop's employee, a volunteer). Kept apart from skiers on purpose:
-- a skiers row would put them in every skier list (Today's Waxing for, the
-- Skis page, a trip's rows, History). A coach who also skis stays a skier
-- with the Coach role. Waxed by on a wax job stays plain text; the grid
-- only suggests staff names, so renaming or removing someone changes no
-- wax job. Every rule goes through can_use_organization(), like the rest
-- of an organization, so sharing a club later shares its staff too.

create table public.organization_staff (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (length(trim(name)) between 1 and 80),
  role text not null default 'wax_tech' check (role in ('wax_tech', 'coach', 'employee', 'volunteer', 'other')),
  email text check (length(email) <= 254),
  phone text check (length(phone) <= 40),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index organization_staff_org on public.organization_staff (organization_id);
-- One name once per organization, whatever its capitals.
create unique index organization_staff_name on public.organization_staff (organization_id, lower(trim(name)));

create trigger set_updated_at before update on public.organization_staff
  for each row execute function public.set_updated_at();

alter table public.organization_staff enable row level security;
create policy "organization_staff: read" on public.organization_staff
  for select to authenticated using (public.can_use_organization(organization_id));
create policy "organization_staff: add" on public.organization_staff
  for insert to authenticated
  with check (user_id = (select auth.uid()) and public.can_use_organization(organization_id));
create policy "organization_staff: change" on public.organization_staff
  for update to authenticated
  using (public.can_use_organization(organization_id)) with check (public.can_use_organization(organization_id));
create policy "organization_staff: remove" on public.organization_staff
  for delete to authenticated using (public.can_use_organization(organization_id));

grant select, insert, delete on public.organization_staff to authenticated;
-- Never the organization or the author: a person cannot be moved to another club.
grant update (name, role, email, phone) on public.organization_staff to authenticated;
grant all on public.organization_staff to service_role;
revoke all on public.organization_staff from anon;
