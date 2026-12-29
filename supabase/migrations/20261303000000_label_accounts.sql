-- Which accounts may make ski labels (the owner's request, 29 December 2026): a
-- tick beside each account on Admin, as Free is. The admin always may.
-- Taking the tick away stops new labels only: one already on a ski must go on
-- answering, so its maker can still change, print or delete it.
alter table public.account_plans add column labels boolean not null default false;
grant insert (labels), update (labels) on public.account_plans to authenticated;

-- Altered, not dropped and made again, so there is no moment without it.
alter policy "ski_labels: admins add own" on public.ski_labels
  with check (
    user_id = (select auth.uid())
    and public.can_use_organization(organization_id)
    and (
      exists (select 1 from public.app_admins a where a.user_id = (select auth.uid()))
      or exists (select 1 from public.account_plans p where p.user_id = (select auth.uid()) and p.labels)
    )
  );
alter policy "ski_labels: admins add own" on public.ski_labels rename to "ski_labels: allowed accounts add own";
