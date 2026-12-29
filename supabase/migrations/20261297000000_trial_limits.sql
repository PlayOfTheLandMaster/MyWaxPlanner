-- The free trial's limits, and read only once it is over (the owner's
-- decisions of 29 December 2026; CLAUDE.md, Plans and fees).
--
-- SWITCHED OFF until plan_settings.limits_from is set, by the owner's word:
-- the preview and the live app share this database, so the rules must be able
-- to arrive before the screens that explain them. To start them:
--   update public.plan_settings set limits_from = now();
-- and to stop them again, set it to null.
--
-- Everything is decided in plan_state(), so a rule or a number changes there
-- and nowhere else. A free account, a paid plan and an admin have no limits.
-- The rules run when a row is added, never when one is changed: whoever is
-- over a limit keeps what they have, and a session under way can be rated.

create table public.plan_settings (
  id boolean primary key default true check (id),
  limits_from timestamptz
);
insert into public.plan_settings (id) values (true);
alter table public.plan_settings enable row level security;
-- No policy and no grant: only the functions below read it.
revoke all on public.plan_settings from anon, authenticated;
grant all on public.plan_settings to service_role;

-- What one account may add. limited is false for an account with no limits.
create function public.plan_state(p_user uuid)
returns table (
  limited boolean, read_only boolean, team boolean, ends_at timestamptz,
  max_skis int, max_glide int, max_grip int, max_waxes int, max_skiers int
)
language plpgsql stable security definer set search_path = '' as $$
declare
  v_from timestamptz := (select s.limits_from from public.plan_settings s);
begin
  limited := false; read_only := false; team := false;
  if v_from is null or v_from > now()
    or exists (select 1 from public.app_admins a where a.user_id = p_user)
    or exists (select 1 from public.account_plans p where p.user_id = p_user and (p.free or p.plan <> 'trial'))
  then
    return next; return;
  end if;
  limited := true;
  -- Six months from when the limits began, or from joining if that is later.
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
revoke all on function public.plan_state(uuid) from public, anon, authenticated;

-- Waxes in an account's box of one kind ('glide' or 'grip'). Cleaners and the rest are not counted.
create function public.plan_waxes(p_user uuid, p_group text) returns int
language sql volatile security definer set search_path = '' as $$
  select count(*)::int from public.user_products up join public.products p on p.id = up.product_id
  where up.user_id = p_user and p.category_group = p_group;
$$;
revoke all on function public.plan_waxes(uuid, text) from public, anon, authenticated;

-- The signed-in person's own plan and how much of it is used, for the screens.
create function public.my_plan() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  s record;
begin
  if v_uid is null then return null; end if;
  select * into s from public.plan_state(v_uid);
  if not s.limited then return jsonb_build_object('limited', false); end if;
  return to_jsonb(s) || jsonb_build_object('used', jsonb_build_object(
    'skis', (select count(*) from public.skis k where k.user_id = v_uid),
    'skiers', (select count(*) from public.skiers k where k.user_id = v_uid),
    'glide', public.plan_waxes(v_uid, 'glide'),
    'grip', public.plan_waxes(v_uid, 'grip')));
end $$;
revoke all on function public.my_plan() from public, anon;
grant execute on function public.my_plan() to authenticated;

-- Refuses a new row past a limit or after the trial. WX001 is this app's own
-- code, so a screen can tell this refusal from a fault. The words end a
-- sentence the app starts ("Could not save the skis: …").
create function public.enforce_plan() returns trigger
language plpgsql volatile security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_group text;
  v_glide int;
  v_grip int;
  s record;
begin
  -- No one signed in: a migration, the SQL editor or the demo season.
  if v_uid is null then return new; end if;
  select * into s from public.plan_state(v_uid);
  if not s.limited then return new; end if;

  -- An upsert of a wax already in the box adds nothing.
  if tg_table_name = 'user_products' then
    if exists (select 1 from public.user_products up where up.user_id = v_uid and up.product_id = new.product_id) then return new; end if;
  end if;

  if s.read_only then
    raise exception 'your free trial has ended, so nothing new can be added. Everything you have is still here to read.' using errcode = 'WX001';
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
      raise exception 'the free trial holds up to %.',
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
revoke all on function public.enforce_plan() from public, anon, authenticated;

-- The records a person makes. Left out on purpose, so that a session under way
-- can still be finished when read only: conditions, photos, layers, skiers'
-- feedback links, who is on a trip, and feedback about the app.
do $$
declare t text;
begin
  foreach t in array array['skis', 'skiers', 'user_products', 'products', 'brands', 'wax_sessions', 'organizations',
    'organization_staff', 'trips', 'wax_boxes', 'learn_notes', 'venues'] loop
    -- Named to run last of a table's "before" triggers (they run in name order).
    execute format('create trigger zz_enforce_plan before insert on public.%I for each row execute function public.enforce_plan()', t);
  end loop;
end $$;
