-- Payments, step 3 (approved by the owner on 29 December 2026): what each paid
-- plan holds, read only once one lapses, and an organization kept while its
-- plan is being paid for.
--
-- The same switch as the trial's limits decides whether any of it applies
-- (plan_settings.limits_from), so someone who pays is never held to less than
-- someone who does not. The rules still run only when a row is added: a move to
-- a smaller plan takes nothing away.

-- Set by record_subscription(), like plan. An admin may still write only `free`.
alter table public.account_plans
  -- Whether the plan will be charged again. False once it is cancelled, while its year runs out.
  add column renews boolean not null default false,
  -- The last paid plan and when it stopped, while nothing is being paid for.
  add column lapsed_plan text,
  add column lapsed_at timestamptz;

-- The columns are as before; null now means "no limit".
--   Individual  you and one more skier, as in the trial: paying never holds less
--   Family      six people: you and five more
--   Club        100 skiers besides you (up to 100), none counted over that or for a shop
-- Skis and waxes have no limit on any paid plan, and staff are never counted.
create or replace function public.plan_state(p_user uuid)
returns table (
  limited boolean, read_only boolean, team boolean, ends_at timestamptz,
  max_skis int, max_glide int, max_grip int, max_waxes int, max_skiers int
)
language plpgsql stable security definer set search_path = '' as $$
declare
  v_from timestamptz := (select s.limits_from from public.plan_settings s);
  v_plan text := coalesce((select p.plan from public.account_plans p where p.user_id = p_user), 'trial');
begin
  limited := false; read_only := false; team := false;
  if v_from is null or v_from > now() or v_plan in ('club_large', 'shop')
    or exists (select 1 from public.app_admins a where a.user_id = p_user)
    or exists (select 1 from public.account_plans p where p.user_id = p_user and p.free)
  then
    return next; return;
  end if;
  limited := true;
  if v_plan <> 'trial' then
    max_skiers := case v_plan when 'individual' then 1 when 'family' then 5 when 'club' then 100 end;
    return next; return;
  end if;
  -- Six months from when the limits began, or from joining if that is later. A
  -- yearly plan that lapses is past that, so it is read only at once; one
  -- refunded in its first days goes back to what was left of the trial.
  select greatest(v_from, u.created_at) + interval '6 months' into ends_at from auth.users u where u.id = p_user;
  read_only := coalesce(ends_at <= now(), false);
  -- A club's or shop's trial is larger: an account with an organization in use.
  team := exists (select 1 from public.organizations o where o.user_id = p_user and o.archived_at is null);
  -- Skiers are the ones added; the account holder is not a skiers row.
  if team then
    max_skis := 5; max_waxes := 10; max_skiers := 5;
  else
    max_skis := 2; max_glide := 2; max_grip := 2; max_waxes := 4; max_skiers := 1;
  end if;
  return next;
end $$;

-- Now also names the plan, and the one that lapsed.
create or replace function public.my_plan() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  s record;
begin
  if v_uid is null then return null; end if;
  select * into s from public.plan_state(v_uid);
  if not s.limited then return jsonb_build_object('limited', false); end if;
  return to_jsonb(s) || coalesce(
    (select jsonb_build_object('plan', a.plan, 'lapsed_plan', a.lapsed_plan, 'lapsed_at', a.lapsed_at)
     from public.account_plans a where a.user_id = v_uid), '{}'::jsonb) || jsonb_build_object('used', jsonb_build_object(
    'skis', (select count(*) from public.skis k where k.user_id = v_uid),
    'skiers', (select count(*) from public.skiers k where k.user_id = v_uid),
    'glide', public.plan_waxes(v_uid, 'glide'),
    'grip', public.plan_waxes(v_uid, 'grip')));
end $$;

-- As before, with words for a paid plan. A limit that is null never refuses.
create or replace function public.enforce_plan() returns trigger
language plpgsql volatile security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_group text;
  v_glide int;
  v_grip int;
  s record;
  acct record;
begin
  -- No one signed in: a migration, the SQL editor or the demo season.
  if v_uid is null then return new; end if;
  select * into s from public.plan_state(v_uid);
  if not s.limited then return new; end if;
  select a.plan, a.lapsed_plan into acct from public.account_plans a where a.user_id = v_uid;

  -- An upsert of a wax already in the box adds nothing.
  if tg_table_name = 'user_products' then
    if exists (select 1 from public.user_products up where up.user_id = v_uid and up.product_id = new.product_id) then return new; end if;
  end if;

  if s.read_only then
    raise exception '% has ended, so nothing new can be added. Everything you have is still here to read.',
      case when acct.lapsed_plan is null then 'your free trial' else 'your plan' end using errcode = 'WX001';
  end if;
  if tg_table_name not in ('skis', 'skiers', 'user_products', 'products') then return new; end if;

  -- One save at a time for an account, or two sent together could both fit.
  perform pg_advisory_xact_lock(hashtext('enforce_plan'), hashtext(v_uid::text));

  if tg_table_name = 'skis' then
    if (select count(*) from public.skis k where k.user_id = v_uid) >= s.max_skis then
      raise exception 'the free trial holds up to % pairs of skis.', s.max_skis using errcode = 'WX001';
    end if;
  elsif tg_table_name = 'skiers' then
    if (select count(*) from public.skiers k where k.user_id = v_uid) >= s.max_skiers then
      raise exception '% holds up to %.',
        case when coalesce(acct.plan, 'trial') = 'trial' then 'the free trial' else 'your plan' end,
        case when s.max_skiers = 1 then '1 skier besides you' else s.max_skiers || ' skiers besides you' end using errcode = 'WX001';
    end if;
  else
    -- A typed-in wax (products) is checked before its row in the box, so a
    -- refusal leaves no wax behind. Its generated group is not worked out yet
    -- in a "before" trigger, so the types are named (as in category_group).
    if tg_table_name = 'products' then
      v_group := case
        when new.category in ('base_prep', 'hydrocarbon', 'synthetic', 'liquid_glider', 'paste_glider', 'powder', 'top_coat', 'fluorocarbon') then 'glide'
        when new.category in ('hardwax', 'klister', 'binder', 'grip_spray', 'grip_tape') then 'grip'
        else 'other' end;
      -- A type added to the list later would be 'other' here and still counted by the box's own row.
    else
      v_group := (select p.category_group from public.products p where p.id = new.product_id);
    end if;
    if v_group not in ('glide', 'grip') then return new; end if;
    v_glide := public.plan_waxes(v_uid, 'glide');
    v_grip := public.plan_waxes(v_uid, 'grip');
    if s.team then
      if v_glide + v_grip >= s.max_waxes then
        raise exception 'the free trial holds up to % glide and grip waxes.', s.max_waxes using errcode = 'WX001';
      end if;
    elsif v_group = 'glide' and v_glide >= s.max_glide then
      raise exception 'the free trial holds up to % glide waxes.', s.max_glide using errcode = 'WX001';
    elsif v_group = 'grip' and v_grip >= s.max_grip then
      raise exception 'the free trial holds up to % grip waxes.', s.max_grip using errcode = 'WX001';
    end if;
  end if;
  return new;
end $$;

-- As before, and says whether the plan renews, or which one has lapsed.
create or replace function public.record_subscription(
  p_id text, p_user uuid, p_customer text, p_plan text, p_status text,
  p_live boolean, p_paid_until timestamptz, p_ends_at timestamptz, p_seen timestamptz
) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := (select u.id from auth.users u where u.id = p_user);
  v_best record;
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
  select s.plan, s.ends_at is null as renews into v_best from public.payment_subscriptions s
    where s.user_id = v_user and s.live and s.status in ('active', 'trialing', 'past_due')
    order by array_position(array['shop', 'club_large', 'club', 'family', 'individual'], s.plan)
    limit 1;
  insert into public.account_plans as a (user_id, plan, renews)
  values (v_user, coalesce(v_best.plan, 'trial'), coalesce(v_best.renews, false))
  on conflict (user_id) do update set
    plan = excluded.plan,
    renews = excluded.renews,
    lapsed_plan = case when excluded.plan <> 'trial' then null when a.plan <> 'trial' then a.plan else a.lapsed_plan end,
    lapsed_at = case when excluded.plan <> 'trial' then null when a.plan <> 'trial' then now() else a.lapsed_at end;
end $$;

-- Whether the caller's Club or Shop plan needs an organization they are about to
-- delete: it will be charged again, and they have no other in use. A function,
-- because a policy on organizations cannot read organizations itself.
create function public.plan_needs_organization() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.account_plans p
      where p.user_id = auth.uid() and p.renews and p.plan in ('club', 'club_large', 'shop'))
    and not exists (select 1 from public.organizations o where o.user_id = auth.uid() and o.archived_at is null);
$$;
revoke all on function public.plan_needs_organization() from public, anon;
grant execute on function public.plan_needs_organization() to authenticated;

alter policy "organizations: delete own archived" on public.organizations
  using (user_id = (select auth.uid()) and archived_at is not null and not (select public.plan_needs_organization()));
