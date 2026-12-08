-- Named wax boxes (the owner's enhancement batch, item 4): a skier may keep
-- several boxes ("Race box", "Travel kit") and plan from one of them. All my
-- waxes is not a row: it is every wax in user_products, and it stays the
-- default, so someone who never makes a box sees nothing new.
--
-- wax_boxes holds the names; wax_box_items says which of the skier's own box
-- rows (user_products) are in which box. A wax can be in several boxes.
-- Both are private to the account, like user_products.

create table if not exists public.wax_boxes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (length(trim(name)) between 1 and 60),
  created_at timestamptz not null default now(),
  unique (user_id, name)
);

create table if not exists public.wax_box_items (
  box_id uuid not null references public.wax_boxes (id) on delete cascade,
  user_product_id uuid not null references public.user_products (id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (box_id, user_product_id)
);
create index if not exists wax_box_items_user_product on public.wax_box_items (user_product_id);

alter table public.wax_boxes enable row level security;
alter table public.wax_box_items enable row level security;

create policy "wax_boxes: own rows" on public.wax_boxes
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

-- A row may join only the skier's own box and the skier's own wax: user_id
-- alone would let a guessed id from someone else's account be linked.
create policy "wax_box_items: own rows" on public.wax_box_items
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (
    user_id = (select auth.uid())
    and exists (select 1 from public.wax_boxes b where b.id = box_id and b.user_id = (select auth.uid()))
    and exists (select 1 from public.user_products u where u.id = user_product_id and u.user_id = (select auth.uid()))
  );

grant select, insert, update, delete on public.wax_boxes to authenticated;
grant select, insert, update, delete on public.wax_box_items to authenticated;
-- Hosted Supabase grants anon everything on a new table (20261244000000).
revoke all on public.wax_boxes from anon;
revoke all on public.wax_box_items from anon;

-- The box a plan was made from, for "Same as last time". A deleted box
-- leaves the plan on All my waxes.
alter table public.recommendations
  add column if not exists wax_box_id uuid references public.wax_boxes (id) on delete set null;
