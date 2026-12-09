-- A later day can now be recorded after the fact (the owner's request,
-- 9 December 2026: "Skied on another day", up to 14 days back), so a day
-- may arrive between two days already numbered: Day 2 on 5 December and
-- Day 3 on 8 December, then 7 December recorded. Until now days were
-- numbered again only after a delete (20261246000000); the same numbering in
-- date order now also follows a day being linked to its wax job or moved in
-- time. The function sets carry_day only, which does not fire this trigger
-- again (it watches carried_from and occurred_at).

create or replace function public.renumber_carry_days()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  root uuid;
begin
  if tg_op = 'DELETE' then
    root := old.carried_from;
  else
    root := new.carried_from;
  end if;
  if root is null then
    return null;
  end if;
  update public.wax_sessions s
     set carry_day = n.day
    from (
      select id, (row_number() over (order by occurred_at, id) + 1)::smallint as day
        from public.wax_sessions
       where carried_from = root
    ) n
   where s.id = n.id and s.carry_day is distinct from n.day;
  return null;
end;
$$;

create trigger wax_sessions_number_carry
  after insert or update of carried_from, occurred_at on public.wax_sessions
  for each row
  when (new.carried_from is not null)
  execute function public.renumber_carry_days();
