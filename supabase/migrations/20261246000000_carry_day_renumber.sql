-- Later days on one wax job stay numbered 2, 3, 4… with no gaps. A day
-- deleted from the middle once left "Day 1" followed by "Day 3" (the owner's
-- pair, 5 December 2026), because the next day is the highest number + 1.
-- After a later day is deleted, the rest of that wax job's days are numbered
-- again in date order; then the one-time fix for days already gapped.

create or replace function public.renumber_carry_days()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  update public.wax_sessions s
     set carry_day = n.day
    from (
      select id, (row_number() over (order by occurred_at, id) + 1)::smallint as day
        from public.wax_sessions
       where carried_from = old.carried_from
    ) n
   where s.id = n.id and s.carry_day is distinct from n.day;
  return null;
end;
$$;

drop trigger if exists wax_sessions_renumber_carry on public.wax_sessions;
create trigger wax_sessions_renumber_carry
  after delete on public.wax_sessions
  for each row
  when (old.carried_from is not null)
  execute function public.renumber_carry_days();

update public.wax_sessions s
   set carry_day = n.day
  from (
    select id, (row_number() over (partition by carried_from order by occurred_at, id) + 1)::smallint as day
      from public.wax_sessions
     where carried_from is not null
  ) n
 where s.id = n.id and s.carry_day is distinct from n.day;
