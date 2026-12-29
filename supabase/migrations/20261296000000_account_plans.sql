-- Each account's plan, and whether the admin has made it free (the owner's
-- request, 29 December 2026; the first step of the plans and fees in
-- CLAUDE.md). Nothing reads it to limit anyone yet.
--
-- No row means a trial that is not free, so existing accounts need none and a
-- sign-up needs no trigger. An admin may write only `free`: `plan` is for the
-- payment service (service role) to set, once there is one.
create table public.account_plans (
  user_id uuid primary key references auth.users (id) on delete cascade,
  plan text not null default 'trial' check (plan in ('trial', 'individual', 'family', 'club', 'club_large', 'shop')),
  free boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger account_plans_updated_at before update on public.account_plans
  for each row execute function public.set_updated_at();

alter table public.account_plans enable row level security;
create policy "account_plans: read own, admins read all" on public.account_plans
  for select to authenticated
  using (user_id = (select auth.uid())
    or exists (select 1 from public.app_admins a where a.user_id = (select auth.uid())));
create policy "account_plans: admins add" on public.account_plans
  for insert to authenticated
  with check (exists (select 1 from public.app_admins a where a.user_id = (select auth.uid())));
create policy "account_plans: admins change" on public.account_plans
  for update to authenticated
  using (exists (select 1 from public.app_admins a where a.user_id = (select auth.uid())))
  with check (exists (select 1 from public.app_admins a where a.user_id = (select auth.uid())));

revoke all on public.account_plans from anon, authenticated;
grant select on public.account_plans to authenticated;
grant insert (user_id, free) on public.account_plans to authenticated;
grant update (free) on public.account_plans to authenticated;
grant all on public.account_plans to service_role;
