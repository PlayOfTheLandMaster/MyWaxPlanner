-- Payments, step 1 of the plan the owner approved on 29 December 2026: the
-- switch, and a record of each subscription as Stripe has it. Nothing is sold
-- yet and the switch starts off. Payments stand apart from the rest of the app:
-- they touch it only by setting account_plans.plan, below.

-- Who sees the paid plans: nobody (off), the admin alone (admin), everyone (on).
create table public.payment_settings (
  id boolean primary key default true check (id),
  mode text not null default 'off' check (mode in ('off', 'admin', 'on')),
  updated_at timestamptz not null default now()
);
insert into public.payment_settings (id) values (true);
create trigger payment_settings_updated_at before update on public.payment_settings
  for each row execute function public.set_updated_at();

alter table public.payment_settings enable row level security;
-- Your plan has to know whether to offer anything, so everyone signed in reads it.
create policy "payment_settings: read" on public.payment_settings for select to authenticated using (true);
create policy "payment_settings: admins switch" on public.payment_settings
  for update to authenticated
  using (exists (select 1 from public.app_admins a where a.user_id = (select auth.uid())))
  with check (exists (select 1 from public.app_admins a where a.user_id = (select auth.uid())));
revoke all on public.payment_settings from anon, authenticated;
grant select on public.payment_settings to authenticated;
grant update (mode) on public.payment_settings to authenticated;
grant all on public.payment_settings to service_role;

create table public.payment_subscriptions (
  -- Stripe's own id (sub_…).
  id text primary key,
  -- Kept when the account goes, so a subscription still being charged can be found and cancelled.
  user_id uuid references auth.users (id) on delete set null,
  customer_id text not null,
  plan text not null check (plan in ('individual', 'family', 'club', 'club_large', 'shop')),
  -- Stripe's word: active, past_due, canceled and so on. Not a check: Stripe may add one.
  status text not null,
  -- False for a purchase made with Stripe's test cards, which never counts as a plan.
  live boolean not null,
  paid_until timestamptz not null,
  -- Set once it has been cancelled and is running out its year.
  ends_at timestamptz,
  -- When Stripe was asked: an answer older than the one held is ignored.
  seen_at timestamptz not null,
  created_at timestamptz not null default now()
);
create index payment_subscriptions_user on public.payment_subscriptions (user_id);

alter table public.payment_subscriptions enable row level security;
create policy "payment_subscriptions: read own, admins read all" on public.payment_subscriptions
  for select to authenticated
  using (user_id = (select auth.uid())
    or exists (select 1 from public.app_admins a where a.user_id = (select auth.uid())));
-- Written only by record_subscription(), as the server's own key: nobody signed in can give themselves a plan.
revoke all on public.payment_subscriptions from anon, authenticated;
grant select on public.payment_subscriptions to authenticated;
grant all on public.payment_subscriptions to service_role;

-- Keeps one subscription as Stripe has it now, and the account's plan with it,
-- in one step. Safe to call twice, or out of order. The plan is the largest one
-- being paid for: past_due counts, as Stripe is still retrying the card.
-- Security definer because the server's key may not read auth.users; only that
-- key may call it.
create function public.record_subscription(
  p_id text, p_user uuid, p_customer text, p_plan text, p_status text,
  p_live boolean, p_paid_until timestamptz, p_ends_at timestamptz, p_seen timestamptz
) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := (select u.id from auth.users u where u.id = p_user);
begin
  -- One at a time for an account, or two at once could each miss the other's row.
  perform pg_advisory_xact_lock(hashtext('record_subscription'), hashtext(coalesce(p_user::text, p_id)));
  insert into public.payment_subscriptions as s
    (id, user_id, customer_id, plan, status, live, paid_until, ends_at, seen_at)
  values (p_id, v_user, p_customer, p_plan, p_status, p_live, p_paid_until, p_ends_at, p_seen)
  on conflict (id) do update set
    user_id = excluded.user_id, customer_id = excluded.customer_id, plan = excluded.plan, status = excluded.status,
    paid_until = excluded.paid_until, ends_at = excluded.ends_at, seen_at = excluded.seen_at
    where s.seen_at <= excluded.seen_at;

  if v_user is null or not p_live then return; end if;
  insert into public.account_plans as a (user_id, plan)
  values (v_user, coalesce((
    select s.plan from public.payment_subscriptions s
    where s.user_id = v_user and s.live and s.status in ('active', 'trialing', 'past_due')
    order by array_position(array['shop', 'club_large', 'club', 'family', 'individual'], s.plan)
    limit 1), 'trial'))
  on conflict (user_id) do update set plan = excluded.plan;
end $$;
revoke all on function public.record_subscription(text, uuid, text, text, text, boolean, timestamptz, timestamptz, timestamptz)
  from public, anon, authenticated;
grant execute on function public.record_subscription(text, uuid, text, text, text, boolean, timestamptz, timestamptz, timestamptz)
  to service_role;
