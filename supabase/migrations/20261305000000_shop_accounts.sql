-- Which accounts are shops (the owner's request, 29 December 2026): a tick on
-- Admin, beside Free and Ski labels. It changes what the account is shown
-- (customers, not skiers; no weather on Today; no Team), never what it may read.
alter table public.account_plans add column shop boolean not null default false;
grant insert (shop), update (shop) on public.account_plans to authenticated;
