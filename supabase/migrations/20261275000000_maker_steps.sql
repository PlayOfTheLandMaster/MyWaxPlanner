-- The maker's own way to put a wax on, in plain English and naming no maker
-- (the owner's request, 11 December 2026: "each maker's own steps stored per
-- wax"). Shown folded as The maker's steps on a wax's page, under a wax on the
-- plan and under a layer while waxing. Plain text, never HTML. Filled by a
-- later migration from the makers' sites and catalogues; empty means none.
-- A shared column like the others: no new grant or policy is needed, and no
-- one but the service role writes shared products.

alter table public.products
  add column if not exists maker_steps text
  check (maker_steps is null or (length(maker_steps) between 10 and 1200));

comment on column public.products.maker_steps is
  'The maker''s application steps in plain English, naming no maker. Plain text.';
