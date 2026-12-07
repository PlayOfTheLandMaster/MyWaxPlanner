-- A wax in the box that its maker no longer sells: fluoro waxes taken off the
-- market, and waxes reformulated or renamed (the owner's request). Kept on the
-- box row, so it is the skier's own mark and works for shared and typed-in
-- waxes alike. Unticked when a wax is added. It changes no suggestion: a wax
-- the skier still has is still suggested (the owner's call); the Shopping list
-- keeps a low one, marked, so a replacement is looked for.
alter table public.user_products add column if not exists discontinued boolean not null default false;
