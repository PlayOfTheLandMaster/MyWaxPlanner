-- An archived organization can be deleted (the owner's request, 29 December
-- 2026). Until now none could: archiving first stays the rule, so a club in
-- use cannot be lost to one tap, and the database holds that rule, not only
-- the screen.
--
-- What goes: the organization, who was in it (skier_organizations) and its
-- staff list, by their own "on delete cascade". What stays: every skier, ski,
-- wax job and rating, and every trip, which only loses its link
-- (trips.organization_id is "on delete set null").
--
-- The account that made it, never can_use_organization(): once a club can be
-- shared between accounts, that function will let the others in, and none of
-- them may delete it.
create policy "organizations: delete own archived" on public.organizations
  for delete to authenticated
  using (user_id = (select auth.uid()) and archived_at is not null);

grant delete on public.organizations to authenticated;
