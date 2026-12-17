-- Who the account waxes for, asked on the welcome screen (the UX plan's
-- layout 5, approved by the owner on 13 December 2026 as Phase 3's one
-- database change): 'own' (my own skis) hides organizations, trips and the
-- skiers step of Getting started; 'team' (a team, club or shop) shows them and
-- starts the checklist with the organization. Null means not asked yet, which
-- shows everything, as before. Changeable on Your Preferences.
alter table public.profiles
  add column waxes_for text check (waxes_for in ('own', 'team'));
