-- Which shops may start a wax job by scanning a ski label (the owner's request,
-- 30 December 2026): a tick on Admin, beside Ski labels, off until ticked. It
-- changes what the shop is shown, never what it may read: the label and its wax
-- job were always its own rows.
alter table public.account_plans add column scan boolean not null default false;
grant insert (scan), update (scan) on public.account_plans to authenticated;
