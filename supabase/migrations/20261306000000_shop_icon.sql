-- A shop's second picture (the owner's request, 29 December 2026): a round icon
-- for the circle on Today, where a wide logo is too small to read. In the public
-- org-logos bucket beside the logo: <user>/<organization>/<file>.
alter table public.organizations add column icon_path text;
grant update (icon_path) on public.organizations to authenticated;
