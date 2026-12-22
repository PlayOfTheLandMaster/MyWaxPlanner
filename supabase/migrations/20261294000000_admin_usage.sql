-- Sign-ups and how much each account uses the app, for the Admin page (the
-- owner's request, 22 December 2026; the first step of the plans and fees in
-- CLAUDE.md). Row Level Security keeps every account's rows to itself, admins
-- included, and that stays: this returns numbers, the account holder's name
-- and email, and two dates. Never a skier's name, a wax, a venue or a rating.
--
-- last_used is the later of the last sign-in and the last time a signed-in
-- device renewed its session (about hourly while in use), as people stay
-- signed in for months. Signing out forgets that device's.
create function public.admin_usage()
returns table (
  user_id uuid, email text, first_name text, last_initial text,
  joined_at timestamptz, last_used timestamptz,
  skiers integer, skis integer, waxes integer, wax_jobs integer, organizations integer
)
language plpgsql
stable
security definer
set search_path to ''
as $$
begin
  if not exists (select 1 from public.app_admins a where a.user_id = (select auth.uid())) then
    raise exception 'Only an admin can see usage.' using errcode = '42501';
  end if;
  return query
    select u.id, u.email::text, p.first_name, p.last_initial, u.created_at,
      greatest(u.last_sign_in_at, (select max(s.updated_at) from auth.sessions s where s.user_id = u.id)),
      (select count(*)::integer from public.skiers k where k.user_id = u.id),
      (select count(*)::integer from public.skis k where k.user_id = u.id),
      (select count(*)::integer from public.user_products b where b.user_id = u.id),
      -- A later day on the same wax is not another wax job.
      (select count(*)::integer from public.wax_sessions w where w.user_id = u.id and w.carried_from is null),
      (select count(*)::integer from public.organizations o where o.user_id = u.id and o.archived_at is null)
    from auth.users u
    left join public.profiles p on p.id = u.id;
end;
$$;

revoke all on function public.admin_usage() from public, anon;
grant execute on function public.admin_usage() to authenticated;
