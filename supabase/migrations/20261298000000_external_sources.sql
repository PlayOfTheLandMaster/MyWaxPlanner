-- Where the shared data comes from, and when each source was last checked
-- (the owner's request, 29 December 2026: Admin → Sources, for the yearly
-- refresh). Only an admin may read or change either table. Nothing in the
-- catalogue points at them: they describe it. How many waxes a maker has, and
-- what is missing, is counted from products each time, never stored here.
create table public.external_sources (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('wax', 'place', 'learn')),
  name text not null unique check (length(btrim(name)) between 1 and 80),
  -- The maker whose waxes it fills, for the live counts. None for a shop that only fills gaps.
  brand_id uuid references public.brands (id) on delete set null,
  urls text[] not null default '{}' check (array_to_string(urls, ' ') ~ '^(https://[^[:space:]]+( https://[^[:space:]]+)*)?$'),
  gives text not null default '' check (length(gives) <= 1000),
  rules text not null default '' check (length(rules) <= 1000),
  notes text not null default '' check (length(notes) <= 2000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index external_sources_brand on public.external_sources (brand_id);
create trigger set_updated_at before update on public.external_sources
  for each row execute function public.set_updated_at();

-- One row a check, so each year's stays on record; the newest is "last checked".
create table public.source_checks (
  id uuid primary key default gen_random_uuid(),
  source_id uuid not null references public.external_sources (id) on delete cascade,
  -- A day ahead is allowed: the reader's date can be ahead of the database's.
  checked_on date not null check (checked_on between date '2026-01-01' and current_date + 1),
  changes text not null default '' check (length(changes) <= 2000),
  created_at timestamptz not null default now()
);
create index source_checks_source on public.source_checks (source_id, checked_on desc);

alter table public.external_sources enable row level security;
alter table public.source_checks enable row level security;
create policy "external_sources: admins read" on public.external_sources for select to authenticated
  using (exists (select 1 from public.app_admins a where a.user_id = (select auth.uid())));
create policy "external_sources: admins change" on public.external_sources for update to authenticated
  using (exists (select 1 from public.app_admins a where a.user_id = (select auth.uid())))
  with check (exists (select 1 from public.app_admins a where a.user_id = (select auth.uid())));
create policy "source_checks: admins read" on public.source_checks for select to authenticated
  using (exists (select 1 from public.app_admins a where a.user_id = (select auth.uid())));
create policy "source_checks: admins add" on public.source_checks for insert to authenticated
  with check (exists (select 1 from public.app_admins a where a.user_id = (select auth.uid())));
create policy "source_checks: admins delete" on public.source_checks for delete to authenticated
  using (exists (select 1 from public.app_admins a where a.user_id = (select auth.uid())));

revoke all on public.external_sources, public.source_checks from anon, authenticated;
grant select on public.external_sources to authenticated;
grant update (urls, gives, rules, notes) on public.external_sources to authenticated;
grant select, delete on public.source_checks to authenticated;
grant insert (source_id, checked_on, changes) on public.source_checks to authenticated;
grant all on public.external_sources, public.source_checks to service_role;

-- What is known today, from the catalogue-refresh skill's table and the
-- migrations that filled the catalogue.
insert into public.external_sources (kind, name, brand_id, urls, gives, rules, notes)
select v.kind, v.name, (select b.id from public.brands b where b.name = v.name and b.created_by is null), v.urls, v.gives, v.rules, v.notes
from (values
  ('wax', 'Dominator', array['https://dominatorwax.com'], 'Names, temperature ranges, iron temperatures, snow types and how to apply, from product pages, tech sheets and guides.', '', 'Glide wax only. The iron figure on a label is a maximum, not a setting. Its guides, labels and pages disagree in places.'),
  ('wax', 'Fast Wax', array['https://skifastwax.com'], 'Names, temperature ranges and iron temperatures, from its own shop.', '', 'Figures are in °F and are converted. fastwax.com is a car-care company, not this maker.'),
  ('wax', 'Guru', array['https://skiwax.ca/collections/guru'], 'Names, temperature ranges and snow types, from a shop, because Guru has no site of its own.', 'The one maker taken from a shop. Where the shop''s title and text differ, use the text.', 'Fluoro is not stated.'),
  ('wax', 'Holmenkol', array['https://www.holmenkol.com'], 'Names, temperature ranges, iron temperatures and snow types, from the table on each product page.', '', 'Glide ranges are snow temperature; grip and klister ranges are air. "FF" means fluoro-free. Text and table disagree on a few waxes.'),
  ('wax', 'HWK', array['https://www.skiwax.tirol/en/product-category/nordic/'], 'Names and temperature ranges, from HWK''s own shop.', 'Use the Nordic range where one is printed.', 'The shop refuses automated reading. In Chrome, open the pages, then Share, Print and save as PDF, and give Claude the files. HWK is not Holmenkol.'),
  ('wax', 'Maplus', array['https://www.maplus.it'], 'Names, temperature ranges, iron temperatures, snow types and how to apply, from product pages and its manual.', '', 'Glide ranges are snow temperature; grip ranges are air. A page''s address may not match its wax: go by the title.'),
  ('wax', 'Masterwax', array['https://cdn.shopify.com/s/files/1/2247/3993/files/2025_Masterwax_Catalog.pdf', 'https://www.masterwax.pro'], 'Names, temperature ranges and iron temperatures, from its 2025 catalogue.', '', 'Its own site cannot be reached by Claude. Look for a newer catalogue.'),
  ('wax', 'Optiwax', array['https://www.optiwax.fi'], 'Names, temperature ranges and iron temperatures, from product pages in Finnish.', 'Where a title and its text differ, use the text. Glide tapes are left out.', 'Fluor lines are fluoro, though the pages do not say so plainly. Prints almost no steps.'),
  ('wax', 'Red Creek', array['https://redcreek.se'], 'Names and temperature ranges, from product titles and the label in its own photos.', 'Where a title and its label differ, use the label.', 'In Swedish. Mostly brushes and tools.'),
  ('wax', 'Rex', array['https://www.rexwax.cz', 'https://rexwax-usa.com'], 'Names, temperature ranges and grip steps, from its importers'' sites.', '', 'Match the two sites by article number. The US site prints no ranges. Snow types are not printed for the common waxes. Rex''s own site cannot be reached by Claude.'),
  ('wax', 'Rode', array['https://cdn.shopify.com/s/files/1/2247/3993/files/RODE_catolog_2024-2025.pdf', 'https://rode.it'], 'Names, temperature ranges, iron temperatures and how to apply, from its 2024–25 catalogue.', 'Racing Glide Blue (−15 to −8) and RX52 (−3 to 0) stay as they are, though the catalogue differs.', 'Its own site cannot be read by Claude. Where a stick has two ranges, use the Middle Europe one. Look for a newer catalogue.'),
  ('wax', 'Skigo', array['https://shopen.skigo.se', 'https://www.skigo.se'], 'Names, temperature ranges, snow types and how to apply, from its shop.', '', 'In Swedish. Product pages are on the shop, not the main site.'),
  ('wax', 'Star', array['https://www.starskiwax.com'], 'Names, temperature ranges, snow types and how to apply, from each line''s page.', '', 'No page per wax: each is a paragraph on its line''s page.'),
  ('wax', 'Start', array['https://www.startskiwax.com'], 'Names, temperature ranges and how to apply, from product pages and two guides.', 'For SG Purple and SG Blue use the guide: the pages have the two ranges swapped.', 'The site''s lists are empty, so pages are read by number. Many lines are fluoro though the name may not say so: read the subtitle.'),
  ('wax', 'Swix', array['https://swixsport.com'], 'Names, temperature ranges for new and old snow, iron temperatures, snow types and its wax manual.', '', 'Each liquid colour is its own product, so a whole line matches no page.'),
  ('wax', 'Toko', array['https://www.toko.ch/wachs-tools/alle-skiwachse/'], 'Names, temperature ranges and snow types, from its German pages.', '', 'Blocks automated reading after two or three pages. Read slowly, or save the pages from Chrome as PDF. No steps yet.'),
  ('wax', 'Vauhti', array['https://vauhti.fi', 'https://vauhti.fi/en/ski-waxing/'], 'Names, temperature ranges, snow types and four how-to guides.', '', 'Slows automated reading: one page at a time. The Swedish and English pages sometimes differ. Four waxes in the list had left its site in December 2026.'),
  ('wax', 'Vola', array['https://vola-racing.com'], 'Names, temperature ranges and iron temperatures, from its pages and catalogue files.', '', 'In French. Glide ranges are air; grip ranges are snow. Much of the range is alpine and is left out.'),
  ('wax', 'skiwax.ca', array['https://skiwax.ca'], 'Missing temperature ranges and snow types for waxes already in the list.', 'A shop: it may fill a gap, never add a wax (except Guru''s) or replace a maker''s figure.', ''),
  ('place', 'OpenStreetMap', array['https://www.openstreetmap.org/copyright', 'https://nominatim.openstreetmap.org'], 'The position of each Canadian ski area in Add a venue, and the search of the whole map.', 'Free with credit: "© OpenStreetMap contributors" must stay on Add a venue. One search a second at most.', 'About 40 Canadian areas were left out in December 2026 because the map did not show them clearly. Look for them again.'),
  ('place', 'OpenSkiMap', array['https://openskimap.org'], 'A checklist of Canadian ski area names only.', 'Take no positions from it: many come from Skimap.org, whose terms are unknown.', ''),
  ('place', 'Open-Meteo', array['https://open-meteo.com', 'https://open-meteo.com/en/pricing'], 'Forecasts, past weather and trail heights. Read live, not stored in the shared list.', 'Free for non-commercial use only: a paid plan is needed before the app charges anyone.', 'Places in Canada use Canada''s weather model. Compare it with a thermometer once a season.'),
  ('place', 'GeoNames', array['https://www.geonames.org'], 'Towns in the place search, through Open-Meteo.', 'Free with credit, which is on Add a venue.', ''),
  ('learn', 'YouTube', array['https://www.youtube.com'], 'The videos in Learn. The app holds links, never copies.', '', 'Open each video once a year: they can be removed or made private.')
) as v (kind, name, urls, gives, rules, notes);

insert into public.source_checks (source_id, checked_on, changes)
select s.id, v.checked_on::date, v.changes
from (values
  ('Dominator', '2026-12-11', 'First added: 33 waxes.'),
  ('Fast Wax', '2026-12-12', 'First added: all 17 waxes.'),
  ('Guru', '2026-12-12', 'First added: all 17 waxes.'),
  ('Holmenkol', '2026-12-11', 'First added: 58 waxes.'),
  ('HWK', '2026-12-11', '3 new waxes, and four UHX waxes changed to the printed Nordic ranges. Only the Nordic list page was read.'),
  ('Maplus', '2026-12-11', '8 new waxes and application steps. Ranges and snow types were filled on 8 December.'),
  ('Masterwax', '2026-12-11', 'Catalogue read: no new waxes. Application steps added.'),
  ('Optiwax', '2026-12-11', 'First added: 57 waxes.'),
  ('Red Creek', '2026-12-11', 'First added: 22 waxes.'),
  ('Rex', '2026-12-11', '47 new waxes and application steps. Ranges were filled on 8 December.'),
  ('Rode', '2026-12-11', '11 new waxes, iron temperatures and application steps.'),
  ('Skigo', '2026-12-11', '3 new waxes and application steps.'),
  ('Star', '2026-12-11', '6 new waxes and application steps.'),
  ('Start', '2026-12-11', '92 new waxes and application steps.'),
  ('Swix', '2026-12-11', '49 new waxes and application steps. Old-snow ranges were filled on 8 December.'),
  ('Toko', '2026-12-11', '4 new waxes. Only partly read: the site blocked us.'),
  ('Vauhti', '2026-12-11', '88 new waxes; application steps from its guides on 12 December.'),
  ('Vola', '2026-12-11', 'First added: 91 waxes.'),
  ('skiwax.ca', '2026-12-08', 'Filled 23 temperature ranges and the snow types of 33 waxes.'),
  ('OpenStreetMap', '2026-12-29', 'Built the list of 203 Canadian ski areas.'),
  ('OpenSkiMap', '2026-12-29', 'Names compared with our list.'),
  ('Open-Meteo', '2026-12-29', 'Places in Canada changed to Canada''s weather model.')
) as v (name, checked_on, changes)
join public.external_sources s on s.name = v.name;
