-- History's saved filters: the screen went when its filters changed (the
-- owner's call), and nothing has read this table since. The owner agreed to
-- drop it on 31 December 2026, with the one filter left in it, their own.
-- The check is for the live database: more than that one row was not agreed.
do $$ begin if (select count(*) from public.saved_filters) > 1 then raise exception 'saved_filters holds more than the one row agreed'; end if; end $$;
drop table public.saved_filters;
