-- Soldà (Montebelluna, Italy) added to the shared brands (created_by null), at
-- the owner's request, so anyone can choose it as the maker under Add a wax.
--
-- The brand only, no waxes yet. The catalogue is a migration from the maker's
-- own print, and Soldà's site (www.soldaskiwax.eu, read 28 November 2026)
-- prints no temperature ranges, fluorine content or iron temperatures: its
-- catalogue page shows names and photos, and the PDF catalogue sits behind a
-- name-and-email form. Waxes follow in a later migration from that catalogue
-- or from photos of the labels.
--
-- temperature_basis 'air', like every other shared brand, until its print
-- says otherwise. Safe to run twice.

insert into public.brands (name, temperature_basis, website, created_by)
select 'Solda', 'air', 'https://www.soldaskiwax.eu', null
where not exists (select 1 from public.brands where created_by is null and lower(name) in ('solda', 'soldà'));
