-- Row Level Security check: proves both what a user CAN do and what they
-- CANNOT do with somebody else's data. Every assertion raises on failure, so
-- the script stops at the first broken rule.
--
-- Run against a LOCAL database only (it creates and removes test users):
--   psql "postgresql://postgres:postgres@127.0.0.1:54322/postgres" \
--     -v ON_ERROR_STOP=1 -f supabase/tests/rls_check.sql
--
-- Everything happens inside one transaction that is rolled back at the end.

-- Only the ok/FAIL notices are worth reading; hide the result rows.
\o /dev/null

begin;

-- Fixtures written as the database owner: two users, a brand, a product and
-- a shared venue. Catalogue rows have to be written this way, which is itself
-- part of what is being checked further down.
-- Sign-up is by invitation, enforced on auth.users itself.
-- Only these two, whatever the local copy holds (undone at the end like the rest).
delete from public.signup_invites;
insert into public.signup_invites (email) values ('a@example.test'), ('b@example.test');
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-00000000000a', 'a@example.test'),
  ('00000000-0000-0000-0000-00000000000b', 'b@example.test');
insert into public.brands (id, name, temperature_basis)
  values ('00000000-0000-0000-0000-0000000000b1', 'RLS Test Brand', 'snow');
insert into public.products (id, brand_id, name, category, temp_min_c, temp_max_c)
  values ('00000000-0000-0000-0000-0000000000c1',
          '00000000-0000-0000-0000-0000000000b1', 'RLS Test Wax', 'hydrocarbon', -8, -2);
insert into public.venues (id, user_id, name)
  values ('00000000-0000-0000-0000-0000000000d0', null, 'Shared Test Venue');

-- Signs in as a test user, the way PostgREST does with a JWT.
create function pg_temp.sign_in(uid uuid) returns void language plpgsql as $$
begin
  perform set_config('role', 'authenticated', true);
  perform set_config('request.jwt.claim.sub', uid::text, true);
  perform set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
end;
$$;

create function pg_temp.expect_error(stmt text, label text) returns void language plpgsql as $$
begin
  execute stmt;
  raise exception 'FAIL (was allowed): %', label;
exception
  when others then
    if sqlerrm like 'FAIL (was allowed)%' then raise; end if;
    raise notice 'ok, refused: % (%)', label, sqlerrm;
end;
$$;

create function pg_temp.expect(cond boolean, label text) returns void language plpgsql as $$
begin
  if not coalesce(cond, false) then raise exception 'FAIL: %', label; end if;
  raise notice 'ok: %', label;
end;
$$;

-- ---------------------------------------------------------------- profiles
select pg_temp.expect(
  (select count(*) from public.profiles
     where id in ('00000000-0000-0000-0000-00000000000a',
                  '00000000-0000-0000-0000-00000000000b')) = 2,
  'a profile is created for every new user');

-- ---------------------------------------------------------------- user A
select pg_temp.sign_in('00000000-0000-0000-0000-00000000000a');

select pg_temp.expect((select count(*) from public.products
                       where id = '00000000-0000-0000-0000-0000000000c1') = 1,
  'A can read the catalogue');
select pg_temp.expect_error(
  $$insert into public.brands (name, temperature_basis) values ('Sneaky', 'air')$$,
  'A cannot add a brand to the shared catalogue');
with t as (update public.products set price = 1
           where id = '00000000-0000-0000-0000-0000000000c1' returning 1)
select pg_temp.expect((select count(*) from t) = 0, 'A cannot change a shared product');
with t as (delete from public.brands where id = '00000000-0000-0000-0000-0000000000b1' returning 1)
select pg_temp.expect((select count(*) from t) = 0, 'A cannot delete a shared brand');

-- Adding a wax the catalogue lacks: A's own brand and product.
insert into public.brands (id, created_by, name, temperature_basis)
  values ('00000000-0000-0000-0000-0000000000b2',
          '00000000-0000-0000-0000-00000000000a', 'A Own Brand', 'air');
insert into public.products (id, brand_id, created_by, name, category)
  values ('00000000-0000-0000-0000-0000000000c2',
          '00000000-0000-0000-0000-0000000000b2',
          '00000000-0000-0000-0000-00000000000a', 'A Own Wax', 'klister');
insert into public.products (id, brand_id, created_by, name, category)
  values ('00000000-0000-0000-0000-0000000000c3',
          '00000000-0000-0000-0000-0000000000b1',  -- a shared brand
          '00000000-0000-0000-0000-00000000000a', 'A Wax Under Shared Brand', 'hardwax');
with t as (update public.products set price = 9
           where id = '00000000-0000-0000-0000-0000000000c2' returning 1)
select pg_temp.expect((select count(*) from t) = 1, 'A can edit their own wax');
-- Counted among the test's own rows: the shared catalogue holds real brands too.
select pg_temp.expect(
  (select count(*) from public.brands
     where id in ('00000000-0000-0000-0000-0000000000b1', '00000000-0000-0000-0000-0000000000b2')) = 2,
  'A sees the shared brand and their own');

insert into public.skis (id, user_id, name, technique, category)
  values ('00000000-0000-0000-0000-0000000000e1',
          '00000000-0000-0000-0000-00000000000a', 'A classic', 'classic', 'waxable');
insert into public.venues (id, user_id, name)
  values ('00000000-0000-0000-0000-0000000000d1',
          '00000000-0000-0000-0000-00000000000a', 'A private venue');
insert into public.conditions (id, user_id, venue_id, source, air_temp_c, snow_temp_c, air_rh_pct)
  values ('00000000-0000-0000-0000-0000000000f1',
          '00000000-0000-0000-0000-00000000000a',
          '00000000-0000-0000-0000-0000000000d1', 'forecast', -5, -7, 85);
insert into public.user_products (id, user_id, product_id)
  values ('00000000-0000-0000-0000-0000000000a1',
          '00000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-0000000000c1');
insert into public.wax_sessions (id, user_id, technique, ski_id, venue_id,
                                 forecast_conditions_id, glide_rating, grip_rating, kick_feel)
  values ('00000000-0000-0000-0000-000000000051',
          '00000000-0000-0000-0000-00000000000a', 'classic',
          '00000000-0000-0000-0000-0000000000e1',
          '00000000-0000-0000-0000-0000000000d0',  -- the shared venue
          '00000000-0000-0000-0000-0000000000f1', 4, 3, 'good');
insert into public.wax_session_layers (user_id, session_id, zone, position, product_id,
                                       user_product_id, method, iron_temp_c)
  values ('00000000-0000-0000-0000-00000000000a',
          '00000000-0000-0000-0000-000000000051', 'glide', 1,
          '00000000-0000-0000-0000-0000000000c1',
          '00000000-0000-0000-0000-0000000000a1', 'iron', 130);
insert into storage.objects (bucket_id, name)
  values ('session-photos', '00000000-0000-0000-0000-00000000000a/s1/photo.jpg');
-- A photo of a wax in A's box (wax-photos, migration 20261212000000).
insert into storage.objects (bucket_id, name)
  values ('wax-photos', '00000000-0000-0000-0000-00000000000a/a1/wax.jpg');
update public.user_products set photo_path = '00000000-0000-0000-0000-00000000000a/a1/wax.jpg'
  where id = '00000000-0000-0000-0000-0000000000a1';
select pg_temp.expect((select photo_path from public.user_products where id = '00000000-0000-0000-0000-0000000000a1') is not null,
  'A can photograph a wax in their own box');

select pg_temp.expect((select air_humidity_band from public.conditions
                       where id = '00000000-0000-0000-0000-0000000000f1') = 'wet',
  'RH 85 % is filed as humid');
select pg_temp.expect((select count(*) from public.wax_session_layers) = 1,
  'A can read their own session layers');
select pg_temp.expect_error(
  $$insert into public.user_products (user_id, product_id)
    values ('00000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-0000000000c1')$$,
  'the same wax cannot be in a box twice');
insert into public.user_tools (user_id, tool_id)
  select '00000000-0000-0000-0000-00000000000a', id from public.tools order by name limit 1;
select pg_temp.expect_error(
  $$insert into public.user_tools (user_id, tool_id)
    select '00000000-0000-0000-0000-00000000000a', id from public.tools order by name limit 1$$,
  'the same tool cannot be ticked twice');
insert into public.user_snow_ranges (user_id, product_id, temp_min_c, temp_max_c)
  values ('00000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-0000000000c1', -6, 0);
select pg_temp.expect((select count(*) from public.user_snow_ranges) = 1,
  'A can keep their own snow range for a shared wax');
with t as (select temp_max_c from public.products where id = '00000000-0000-0000-0000-0000000000c1')
select pg_temp.expect((select temp_max_c from t) = -2 and
  (select count(*) from public.user_snow_ranges where product_id = '00000000-0000-0000-0000-0000000000c1') = 1,
  'the shared wax itself is unchanged by A''s snow range');
select pg_temp.expect_error(
  $$insert into public.user_snow_ranges (user_id, product_id, temp_min_c, temp_max_c)
    values ('00000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-0000000000c1', -2, -8)$$,
  'a snow range cannot run backwards');
select pg_temp.expect_error(
  $$insert into public.conditions (user_id, source, snow_temp_c)
    values ('00000000-0000-0000-0000-00000000000a', 'observed', 1)$$,
  'snow warmer than 0 °C is refused');
select pg_temp.expect_error(
  $$insert into public.wax_sessions (user_id, technique, grip_rating)
    values ('00000000-0000-0000-0000-00000000000a', 'skate', 4)$$,
  'a skate session cannot carry a grip rating');
select pg_temp.expect_error(
  $$insert into storage.objects (bucket_id, name)
    values ('session-photos', '00000000-0000-0000-0000-00000000000b/s1/photo.jpg')$$,
  'A cannot upload into B''s photo folder');
select pg_temp.expect_error(
  $$insert into storage.objects (bucket_id, name)
    values ('wax-photos', '00000000-0000-0000-0000-00000000000b/a1/wax.jpg')$$,
  'A cannot upload into B''s wax photo folder');
select pg_temp.expect_error(
  $$update public.user_products set photo_path = '00000000-0000-0000-0000-00000000000b/a1/wax.jpg'
    where id = '00000000-0000-0000-0000-0000000000a1'$$,
  'a wax photo must sit in its owner''s own folder');
-- Skier photos (20261229000000): the account's own folder only, both ways.
insert into storage.objects (bucket_id, name)
  values ('skier-photos', '00000000-0000-0000-0000-00000000000a/me/a.jpg');
update public.profiles set photo_path = '00000000-0000-0000-0000-00000000000a/me/a.jpg'
  where id = '00000000-0000-0000-0000-00000000000a';
select pg_temp.expect((select photo_path from public.profiles where id = '00000000-0000-0000-0000-00000000000a') is not null,
  'A can give themselves a photo');
select pg_temp.expect_error(
  $$insert into storage.objects (bucket_id, name)
    values ('skier-photos', '00000000-0000-0000-0000-00000000000b/me/b.jpg')$$,
  'A cannot upload into B''s skier photo folder');
select pg_temp.expect_error(
  $$update public.profiles set photo_path = '00000000-0000-0000-0000-00000000000b/me/b.jpg'
    where id = '00000000-0000-0000-0000-00000000000a'$$,
  'a skier photo must sit in its owner''s own folder');
with t as (update public.venues set name = 'Mine now'
           where id = '00000000-0000-0000-0000-0000000000d0' returning 1)
select pg_temp.expect((select count(*) from t) = 0, 'A cannot edit a shared venue');
insert into public.user_snow_ranges (user_id, product_id, iron_temp_c)
  values ('00000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-0000000000c2', 135);
select pg_temp.expect((select count(*) from public.user_snow_ranges where iron_temp_c = 135) = 1,
  'A can keep only an iron temperature for a wax');
insert into public.learn_notes (id, section, title, body)
  values ('00000000-0000-0000-0000-0000000000e1', 'how_to', 'Hot scrape', 'Iron in, scrape warm.');
select pg_temp.expect((select user_id from public.learn_notes where id = '00000000-0000-0000-0000-0000000000e1')
  = '00000000-0000-0000-0000-00000000000a', 'A can write a waxing note, and it is theirs');
with t as (update public.learn_notes set title = 'Hot scrape, twice' where id = '00000000-0000-0000-0000-0000000000e1' returning 1)
select pg_temp.expect((select count(*) from t) = 1, 'A can edit their own note');
select pg_temp.expect_error(
  $$insert into public.learn_notes (section, title) values ('diary', 'x')$$,
  'a note must be in one of the sections');
select pg_temp.expect_error(
  $$update public.learn_notes set published = true where id = '00000000-0000-0000-0000-0000000000e1'$$,
  'someone who is not an admin cannot publish a note');
insert into public.device_forecasts (place, past_days, data) values ('50.36,-119.06,1600', 14, '{"hourly": {}}');
select pg_temp.expect((select user_id from public.device_forecasts where place = '50.36,-119.06,1600')
  = '00000000-0000-0000-0000-00000000000a', 'A can keep a forecast their device fetched, and it is theirs');
-- Named wax boxes (20261254000000).
insert into public.wax_boxes (id, name) values ('00000000-0000-0000-0000-0000000000e1', 'Race box');
insert into public.wax_box_items (box_id, user_product_id)
  values ('00000000-0000-0000-0000-0000000000e1', '00000000-0000-0000-0000-0000000000a1');
select pg_temp.expect((select count(*) from public.wax_box_items where box_id = '00000000-0000-0000-0000-0000000000e1') = 1,
  'A can make a wax box and put their own wax in it');

-- ---------------------------------------------------------------- user B
select pg_temp.sign_in('00000000-0000-0000-0000-00000000000b');

select pg_temp.expect((select count(*) from public.skis) = 0, 'B cannot see A''s skis');
select pg_temp.expect_error($$select 1 from public.ski_codes$$, 'nobody reads the list of Ski IDs');
select pg_temp.expect_error($$select public.new_ski_code()$$, 'nobody can use up Ski IDs');
select pg_temp.expect((select count(*) from public.wax_sessions) = 0, 'B cannot see A''s sessions');
select pg_temp.expect((select count(*) from public.wax_session_layers) = 0, 'B cannot see A''s layers');
select pg_temp.expect((select count(*) from public.conditions) = 0, 'B cannot see A''s conditions');
select pg_temp.expect((select count(*) from public.user_products) = 0, 'B cannot see A''s wax box');
select pg_temp.expect((select count(*) from public.user_tools) = 0, 'B cannot see A''s tools');
select pg_temp.expect((select count(*) from public.user_snow_ranges) = 0, 'B cannot see A''s snow ranges');
select pg_temp.expect((select count(*) from public.wax_boxes) = 0, 'B cannot see A''s wax boxes');
select pg_temp.expect((select count(*) from public.wax_box_items) = 0, 'B cannot see what is in A''s wax boxes');
insert into public.wax_boxes (id, name) values ('00000000-0000-0000-0000-0000000000e2', 'B box');
select pg_temp.expect((select count(*) from public.wax_boxes) = 1, 'B can make a wax box of their own');
select pg_temp.expect_error($$insert into public.wax_box_items (box_id, user_product_id)
  values ('00000000-0000-0000-0000-0000000000e2', '00000000-0000-0000-0000-0000000000a1')$$,
  'B cannot put A''s wax in their own box');
select pg_temp.expect_error($$insert into public.wax_box_items (box_id, user_product_id)
  values ('00000000-0000-0000-0000-0000000000e1', '00000000-0000-0000-0000-0000000000a1')$$,
  'B cannot add to A''s box');
with t as (update public.user_snow_ranges set temp_min_c = -20 returning 1)
select pg_temp.expect((select count(*) from t) = 0, 'B cannot change A''s snow range');
select pg_temp.expect_error(
  $$insert into public.user_snow_ranges (user_id, product_id, temp_min_c)
    values ('00000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-0000000000c1', -5)$$,
  'B cannot add a snow range in A''s name');
select pg_temp.expect_error(
  $$insert into public.user_snow_ranges (user_id, product_id, temp_min_c)
    values ('00000000-0000-0000-0000-00000000000b', '00000000-0000-0000-0000-0000000000c2', -5)$$,
  'B cannot add a snow range for a wax only A can see');
select pg_temp.expect((select count(*) from public.learn_notes) = 0, 'B cannot read A''s waxing notes');
with t as (update public.learn_notes set body = '' returning 1)
select pg_temp.expect((select count(*) from t) = 0, 'B cannot change A''s notes');
with t as (delete from public.learn_notes returning 1)
select pg_temp.expect((select count(*) from t) = 0, 'B cannot delete A''s notes');
select pg_temp.expect_error(
  $$insert into public.learn_notes (user_id, section, title)
    values ('00000000-0000-0000-0000-00000000000a', 'other', 'In A''s name')$$,
  'B cannot write a note in A''s name');
select pg_temp.expect((select count(*) from public.device_forecasts) = 0, 'B cannot read A''s device forecasts');
with t as (update public.device_forecasts set data = '{}' returning 1)
select pg_temp.expect((select count(*) from t) = 0, 'B cannot change A''s device forecasts');
select pg_temp.expect_error(
  $$insert into public.device_forecasts (user_id, place, past_days, data)
    values ('00000000-0000-0000-0000-00000000000a', 'x', 2, '{}')$$,
  'B cannot keep a forecast in A''s name');
select pg_temp.expect((select count(*) from public.profiles) = 1, 'B sees only their own profile');
-- Only shared rows (created_by null) may be visible to B so far: B has typed
-- nothing in yet, and none of A's may show. The test's shared rows must be there.
select pg_temp.expect(
  not exists (select 1 from public.brands where created_by is not null)
  and exists (select 1 from public.brands where id = '00000000-0000-0000-0000-0000000000b1'),
  'B sees the shared brand but not the one A typed in');
select pg_temp.expect(
  not exists (select 1 from public.products where created_by is not null)
  and exists (select 1 from public.products where id = '00000000-0000-0000-0000-0000000000c1'),
  'B sees the shared wax but not the ones A typed in');
select pg_temp.expect((select count(*) from storage.objects) = 0, 'B cannot see A''s photos');
-- Shared venues (Calgary, Bow Valley, Kananaskis) are seeded too, so check the
-- test's own rows rather than the whole list.
select pg_temp.expect(
  not exists (select 1 from public.venues where user_id is not null)
  and exists (select 1 from public.venues where id = '00000000-0000-0000-0000-0000000000d0'),
  'B sees the shared venue but not A''s private one');

select pg_temp.expect((select count(*) from storage.objects where bucket_id = 'skier-photos'
                       and name like '00000000-0000-0000-0000-00000000000a/%') = 0,
  'B cannot see A''s skier photos');
-- Writing into A's rows: RLS makes them invisible, so updates touch nothing.
with t as (update public.skis set name = 'stolen' returning 1)
select pg_temp.expect((select count(*) from t) = 0, 'B cannot rename A''s ski');
with t as (delete from public.wax_sessions returning 1)
select pg_temp.expect((select count(*) from t) = 0, 'B cannot delete A''s session');
with t as (update public.profiles set display_name = 'x'
           where id = '00000000-0000-0000-0000-00000000000a' returning 1)
select pg_temp.expect((select count(*) from t) = 0, 'B cannot edit A''s profile');

select pg_temp.expect_error(
  $$insert into public.brands (created_by, name, temperature_basis)
    values ('00000000-0000-0000-0000-00000000000a', 'Planted', 'snow')$$,
  'B cannot add a brand in A''s name');
select pg_temp.expect_error(
  $$insert into public.products (brand_id, created_by, name, category)
    values ('00000000-0000-0000-0000-0000000000b2',
            '00000000-0000-0000-0000-00000000000b', 'Sneaky', 'hardwax')$$,
  'B cannot add a wax under A''s own brand');
with t as (update public.products set price = 0
           where id = '00000000-0000-0000-0000-0000000000c2' returning 1)
select pg_temp.expect((select count(*) from t) = 0, 'B cannot edit A''s wax');
select pg_temp.expect_error(
  $$insert into public.skis (user_id, name, technique)
    values ('00000000-0000-0000-0000-00000000000a', 'planted', 'skate')$$,
  'B cannot create a ski in A''s name');
select pg_temp.expect_error(
  $$insert into public.wax_sessions (user_id, technique, ski_id)
    values ('00000000-0000-0000-0000-00000000000b', 'classic',
            '00000000-0000-0000-0000-0000000000e1')$$,
  'B cannot log a session on A''s ski');
select pg_temp.expect_error(
  $$insert into public.wax_session_layers (user_id, session_id, zone, position)
    values ('00000000-0000-0000-0000-00000000000b',
            '00000000-0000-0000-0000-000000000051', 'grip', 1)$$,
  'B cannot add a layer to A''s session');
select pg_temp.expect_error(
  $$insert into public.conditions (user_id, venue_id, source)
    values ('00000000-0000-0000-0000-00000000000b',
            '00000000-0000-0000-0000-0000000000d1', 'observed')$$,
  'B cannot record conditions at A''s private venue');
select pg_temp.expect_error(
  $$update public.profiles set home_venue_id = '00000000-0000-0000-0000-0000000000d1'
    where id = '00000000-0000-0000-0000-00000000000b'$$,
  'B cannot make A''s private venue their home');

-- And B can do all of this with their own data.
insert into public.skis (user_id, name, technique)
  values ('00000000-0000-0000-0000-00000000000b', 'B skate', 'skate');
-- B may use the same brand name A typed: each person's own brands are separate.
insert into public.brands (created_by, name, temperature_basis)
  values ('00000000-0000-0000-0000-00000000000b', 'A Own Brand', 'snow');
update public.profiles set units = 'f', home_venue_id = '00000000-0000-0000-0000-0000000000d0'
  where id = '00000000-0000-0000-0000-00000000000b';
select pg_temp.expect((select units from public.profiles) = 'f',
  'B can change their own settings and pick a shared home venue');

-- ---------------------------------------------------------------- invitations
reset role;
select pg_temp.expect((select count(*) from public.signup_invites where used_at is not null) = 2,
  'an invitation is marked used when its account is created');
select pg_temp.expect_error($$insert into auth.users (id, email)
  values ('00000000-0000-0000-0000-00000000000c', 'stranger@example.test')$$,
  'nobody can sign up without an invitation');
insert into public.app_admins (user_id) values ('00000000-0000-0000-0000-00000000000a');
select pg_temp.sign_in('00000000-0000-0000-0000-00000000000a');
insert into public.signup_invites (email, invited_by)
  values ('friend@example.test', '00000000-0000-0000-0000-00000000000a');
select pg_temp.expect((select count(*) from public.signup_invites) = 3,
  'an admin can add and read invitations');
insert into public.venues (user_id, name)
  values ('00000000-0000-0000-0000-00000000000a', 'Admin Nordic Centre');
select pg_temp.expect((select user_id from public.venues where name = 'Admin Nordic Centre') is null,
  'a venue an admin adds goes on the shared list');
with t as (update public.learn_notes set published = true where id = '00000000-0000-0000-0000-0000000000e1' returning 1)
select pg_temp.expect((select count(*) from t) = 1, 'an admin can publish their own note');
reset role;
select pg_temp.sign_in('00000000-0000-0000-0000-00000000000b');
select pg_temp.expect((select count(*) from public.signup_invites) = 0,
  'someone who is not an admin cannot read invitations');
select pg_temp.expect_error($$insert into public.signup_invites (email) values ('mine@example.test')$$,
  'someone who is not an admin cannot invite');
select pg_temp.expect((select count(*) from public.venues where name = 'Admin Nordic Centre') = 1,
  'everyone sees a venue the admin added');
select pg_temp.expect((select count(*) from public.learn_notes where id = '00000000-0000-0000-0000-0000000000e1') = 1,
  'everyone can read a note the admin published');
with t as (update public.learn_notes set title = 'Changed by B' where id = '00000000-0000-0000-0000-0000000000e1' returning 1)
select pg_temp.expect((select count(*) from t) = 0, 'a published note can be changed only by its writer');
with t as (delete from public.learn_notes where id = '00000000-0000-0000-0000-0000000000e1' returning 1)
select pg_temp.expect((select count(*) from t) = 0, 'a published note can be deleted only by its writer');
select pg_temp.expect_error(
  $$insert into public.learn_notes (section, title, published) values ('other', 'For everyone', true)$$,
  'someone who is not an admin cannot write a published note');
insert into public.venues (user_id, name)
  values ('00000000-0000-0000-0000-00000000000b', 'B''s Secret Loop');
select pg_temp.expect((select user_id from public.venues where name = 'B''s Secret Loop') = '00000000-0000-0000-0000-00000000000b',
  'a venue anyone else adds stays their own');
select pg_temp.expect_error($$insert into public.venues (user_id, name) values (null, 'Sneaky shared')$$,
  'someone who is not an admin cannot add a shared venue');
with t as (delete from public.venues where name = 'Admin Nordic Centre' returning 1)
select pg_temp.expect((select count(*) from t) = 0, 'someone who is not an admin cannot delete a shared venue');
reset role;
select pg_temp.sign_in('00000000-0000-0000-0000-00000000000a');
with t as (delete from public.venues where name = 'Admin Nordic Centre' returning 1)
select pg_temp.expect((select count(*) from t) = 1, 'an admin can delete a shared venue');
reset role;
select pg_temp.sign_in('00000000-0000-0000-0000-00000000000b');
delete from public.signup_invites;
reset role;
select pg_temp.expect((select count(*) from public.signup_invites) = 3,
  'someone who is not an admin cannot remove invitations');

-- ------------------------------------------- pictures for everyone (catalogue)
-- A shared wax's picture (migration 20261226000000): only an admin uploads it
-- and points the wax at it, only on a shared wax, only in that wax's folder;
-- everyone signed in can see it. A is the admin since the invitations section.
reset role;
select pg_temp.sign_in('00000000-0000-0000-0000-00000000000b');
select pg_temp.expect_error($$insert into storage.objects (bucket_id, name)
  values ('catalogue-photos', '00000000-0000-0000-0000-0000000000c1/b.jpg')$$,
  'someone who is not an admin cannot upload a picture for everyone');
select pg_temp.expect_error($$select public.set_catalogue_photo('00000000-0000-0000-0000-0000000000c1', null)$$,
  'someone who is not an admin cannot set a picture for everyone');
-- The wax spreadsheet's one door (set_wax_details): an admin for shared waxes,
-- the owner for a typed-in one, nobody else.
select pg_temp.expect_error($$select public.set_wax_details('00000000-0000-0000-0000-0000000000c1', 120::smallint, '{}', '{}', 'unknown')$$,
  'someone who is not an admin cannot change a shared wax''s details');
select pg_temp.expect_error($$select public.set_wax_details('00000000-0000-0000-0000-0000000000c2', 120::smallint, '{}', '{}', 'unknown')$$,
  'nobody can change the details of someone else''s typed-in wax');
reset role;
select pg_temp.sign_in('00000000-0000-0000-0000-00000000000a');
insert into storage.objects (bucket_id, name)
  values ('catalogue-photos', '00000000-0000-0000-0000-0000000000c1/a.jpg');
select public.set_catalogue_photo('00000000-0000-0000-0000-0000000000c1', '00000000-0000-0000-0000-0000000000c1/a.jpg');
select pg_temp.expect((select photo_path from public.products where id = '00000000-0000-0000-0000-0000000000c1')
                      = '00000000-0000-0000-0000-0000000000c1/a.jpg',
  'an admin can give a shared wax a picture for everyone');
select pg_temp.expect_error($$select public.set_catalogue_photo('00000000-0000-0000-0000-0000000000c2', null)$$,
  'an admin cannot give a typed-in wax a picture for everyone');
select public.set_wax_details('00000000-0000-0000-0000-0000000000c1', 130::smallint, '{falling}', '{dry}', 'fluoro_free');
select pg_temp.expect((select iron_temp_c = 130 and snow_types = '{falling}' and fluoro_status = 'fluoro_free'
                       from public.products where id = '00000000-0000-0000-0000-0000000000c1'),
  'an admin can fill in a shared wax''s details');
select public.set_wax_details('00000000-0000-0000-0000-0000000000c2', null, '{}', '{wet}', 'unknown');
select pg_temp.expect((select humidity_bands = '{wet}' from public.products where id = '00000000-0000-0000-0000-0000000000c2'),
  'the owner can fill in their own typed-in wax''s details');
select pg_temp.expect_error($$select public.set_catalogue_photo('00000000-0000-0000-0000-0000000000c1',
  '00000000-0000-0000-0000-0000000000c2/a.jpg')$$,
  'a picture for everyone must be in its own wax''s folder');
reset role;
select pg_temp.sign_in('00000000-0000-0000-0000-00000000000b');
select pg_temp.expect((select count(*) from storage.objects
                       where bucket_id = 'catalogue-photos' and name = '00000000-0000-0000-0000-0000000000c1/a.jpg') = 1,
  'everyone signed in can see a picture for everyone');

-- ------------------------------------------- organizations and trips
reset role;
select pg_temp.sign_in('00000000-0000-0000-0000-00000000000a');
insert into public.skiers (id, user_id, name) values ('00000000-0000-0000-0000-0000000000f1', '00000000-0000-0000-0000-00000000000a', 'Org skier A')
  on conflict do nothing;
insert into public.organizations (id, name, kind) values ('00000000-0000-0000-0000-0000000000f2', 'Club A', 'club');
select pg_temp.expect((select count(*) from public.organizations where id = '00000000-0000-0000-0000-0000000000f2') = 1,
  'A can make an organization and read it back');
insert into public.skier_organizations (skier_id, organization_id, role, group_label)
  values ('00000000-0000-0000-0000-0000000000f1', '00000000-0000-0000-0000-0000000000f2', 'athlete', 'U16');
select pg_temp.expect((select count(*) from public.skier_organizations) >= 1, 'A can put their skier in their organization');
insert into public.organization_staff (organization_id, name, role)
  values ('00000000-0000-0000-0000-0000000000f2', 'Wax tech A', 'wax_tech');
select pg_temp.expect((select count(*) from public.organization_staff) = 1, 'A can add staff to their organization');
select pg_temp.expect_error($$update public.organization_staff set organization_id = gen_random_uuid()$$,
  'staff cannot be moved to another organization');
select pg_temp.expect_error($$update public.organization_staff set user_id = '00000000-0000-0000-0000-00000000000b'$$,
  'nobody can change who added a staff person');
update public.organization_staff set name = 'Wax tech A2', role = 'coach', email = 'staff@example.com', phone = '1';
select pg_temp.expect((select name = 'Wax tech A2' and role = 'coach' from public.organization_staff), 'A can edit their staff');
insert into public.trips (id, name, kind, starts_on, organization_id)
  values ('00000000-0000-0000-0000-0000000000f3', 'Race A', 'race', current_date, '00000000-0000-0000-0000-0000000000f2');
insert into public.trip_skiers (trip_id, skier_id) values ('00000000-0000-0000-0000-0000000000f3', '00000000-0000-0000-0000-0000000000f1');
select pg_temp.expect((select count(*) from public.trip_skiers) >= 1, 'A can put their skier on their trip');
update public.organizations set archived_at = now() where id = '00000000-0000-0000-0000-0000000000f2';
select pg_temp.expect((select archived_at is not null from public.organizations where id = '00000000-0000-0000-0000-0000000000f2'),
  'A can archive their organization');
update public.organizations set day_wax = '{"set_at": "2026-12-30T15:00:00Z", "layers": []}' where id = '00000000-0000-0000-0000-0000000000f2';
select pg_temp.expect((select day_wax is not null from public.organizations where id = '00000000-0000-0000-0000-0000000000f2'),
  'A can set today''s wax');
-- Feedback consent: the database stamps the date, and clears it on untick.
update public.skiers set feedback_consent = true, contact_email = 'a@example.com' where id = '00000000-0000-0000-0000-0000000000f1';
select pg_temp.expect((select feedback_consent_at is not null from public.skiers where id = '00000000-0000-0000-0000-0000000000f1'),
  'ticking consent records when');
update public.skiers set feedback_consent_at = null where id = '00000000-0000-0000-0000-0000000000f1';
select pg_temp.expect((select feedback_consent_at is not null from public.skiers where id = '00000000-0000-0000-0000-0000000000f1'),
  'the consent date cannot be cleared while consent stands');
update public.skiers set feedback_consent = false where id = '00000000-0000-0000-0000-0000000000f1';
select pg_temp.expect((select feedback_consent_at is null from public.skiers where id = '00000000-0000-0000-0000-0000000000f1'),
  'unticking consent clears the date');
select pg_temp.expect_error($$update public.organizations set user_id = '00000000-0000-0000-0000-00000000000b'
  where id = '00000000-0000-0000-0000-0000000000f2'$$, 'nobody can hand an organization to another account');
-- Deleting: only an archived one. A refused delete is no error, it touches no rows.
insert into public.organizations (id, name) values ('00000000-0000-0000-0000-0000000000e2', 'Club A gone');
insert into public.skier_organizations (skier_id, organization_id) values ('00000000-0000-0000-0000-0000000000f1', '00000000-0000-0000-0000-0000000000e2');
insert into public.organization_staff (organization_id, name) values ('00000000-0000-0000-0000-0000000000e2', 'Staff gone');
insert into public.trips (id, name, starts_on, organization_id) values ('00000000-0000-0000-0000-0000000000e3', 'Trip kept', current_date, '00000000-0000-0000-0000-0000000000e2');
delete from public.organizations where id = '00000000-0000-0000-0000-0000000000e2';
select pg_temp.expect((select count(*) from public.organizations where id = '00000000-0000-0000-0000-0000000000e2') = 1,
  'an organization in use cannot be deleted');
update public.organizations set archived_at = now() where id = '00000000-0000-0000-0000-0000000000e2';
delete from public.organizations where id = '00000000-0000-0000-0000-0000000000e2';
select pg_temp.expect((select count(*) from public.organizations where id = '00000000-0000-0000-0000-0000000000e2') = 0, 'A can delete their archived organization');
select pg_temp.expect((select count(*) from public.skier_organizations where organization_id = '00000000-0000-0000-0000-0000000000e2') = 0
  and (select count(*) from public.organization_staff where organization_id = '00000000-0000-0000-0000-0000000000e2') = 0, 'its members and staff list go with it');
select pg_temp.expect((select count(*) from public.skiers where id = '00000000-0000-0000-0000-0000000000f1') = 1
  and (select organization_id is null from public.trips where id = '00000000-0000-0000-0000-0000000000e3'), 'its skier and its trip are kept, the trip unlinked');
delete from public.trips where id = '00000000-0000-0000-0000-0000000000e3';

reset role;
select pg_temp.sign_in('00000000-0000-0000-0000-00000000000b');
select pg_temp.expect((select count(*) from public.organizations) = 0, 'B cannot see A''s organizations');
select pg_temp.expect((select count(*) from public.skier_organizations) = 0, 'B cannot see who is in A''s organizations');
select pg_temp.expect((select count(*) from public.trips) = 0, 'B cannot see A''s trips');
select pg_temp.expect((select count(*) from public.trip_skiers) = 0, 'B cannot see who is on A''s trips');
select pg_temp.expect((select count(*) from public.organization_staff) = 0, 'B cannot see A''s staff');
select pg_temp.expect_error($$insert into public.organization_staff (organization_id, name)
  values ('00000000-0000-0000-0000-0000000000f2', 'Intruder')$$, 'B cannot add staff to A''s organization');
select pg_temp.expect((select count(*) from public.skiers where contact_email = 'a@example.com') = 0, 'B cannot read A''s skiers'' contact details');
insert into public.skiers (id, user_id, name) values ('00000000-0000-0000-0000-0000000000f4', '00000000-0000-0000-0000-00000000000b', 'Org skier B');
select pg_temp.expect_error($$insert into public.skier_organizations (skier_id, organization_id)
  values ('00000000-0000-0000-0000-0000000000f4', '00000000-0000-0000-0000-0000000000f2')$$,
  'B cannot put their skier in A''s organization');
select pg_temp.expect_error($$insert into public.skier_organizations (skier_id, organization_id)
  values ('00000000-0000-0000-0000-0000000000f1', '00000000-0000-0000-0000-0000000000f2')$$,
  'B cannot add A''s skier to anything');
select pg_temp.expect_error($$insert into public.trip_skiers (trip_id, skier_id)
  values ('00000000-0000-0000-0000-0000000000f3', '00000000-0000-0000-0000-0000000000f4')$$,
  'B cannot put a skier on A''s trip');
select pg_temp.expect_error($$insert into public.trips (name, starts_on, organization_id)
  values ('B trip', current_date, '00000000-0000-0000-0000-0000000000f2')$$,
  'B cannot make a trip for A''s organization');
insert into public.organizations (name) values ('Club B');
select pg_temp.expect((select count(*) from public.organizations) = 1, 'B can make an organization of their own');
update public.organizations set name = 'Taken' where id = '00000000-0000-0000-0000-0000000000f2';
update public.organizations set day_wax = null where id = '00000000-0000-0000-0000-0000000000f2';
-- Archived above, so only the owner rule stands in the way; the check below reads it still there.
delete from public.organizations where id = '00000000-0000-0000-0000-0000000000f2';
reset role;
select pg_temp.expect((select name from public.organizations where id = '00000000-0000-0000-0000-0000000000f2') = 'Club A',
  'B cannot rename or delete A''s organization');
select pg_temp.expect((select day_wax is not null from public.organizations where id = '00000000-0000-0000-0000-0000000000f2'),
  'B cannot clear A''s today''s wax');

-- ------------------------------------------------------ skier feedback
reset role;
select pg_temp.sign_in('00000000-0000-0000-0000-00000000000a');
insert into public.wax_sessions (id, user_id, occurred_at, technique, mode, skier_id, waxed_at, status)
  values ('00000000-0000-0000-0000-0000000000f5', '00000000-0000-0000-0000-00000000000a', now() - interval '1 day', 'skate', 'recreational',
          '00000000-0000-0000-0000-0000000000f1', now() - interval '1 day', 'planned');
-- Consent was unticked above: no link.
select pg_temp.expect_error($$insert into public.feedback_requests (session_id, skier_id)
  values ('00000000-0000-0000-0000-0000000000f5', '00000000-0000-0000-0000-0000000000f1')$$,
  'no feedback link for a skier without consent');
update public.skiers set feedback_consent = true where id = '00000000-0000-0000-0000-0000000000f1';
insert into public.feedback_requests (id, session_id, skier_id)
  values ('00000000-0000-0000-0000-0000000000f6', '00000000-0000-0000-0000-0000000000f5', '00000000-0000-0000-0000-0000000000f1');
select pg_temp.expect((select count(*) from public.feedback_requests) = 1, 'A can make a feedback link for a consenting skier');
select pg_temp.expect_error($$update public.feedback_requests set used_at = null$$,
  'nobody signed in can make a used link unused');
select pg_temp.expect_error($$update public.feedback_requests set token = 'chosen-by-hand-not-random-at-all'$$,
  'nobody can choose a link''s token');
update public.feedback_requests set expires_at = expires_at - interval '1 day';
select pg_temp.expect((select expires_at < now() + interval '13 days 1 hour' from public.feedback_requests), 'A can close their link early');
select pg_temp.expect_error($$insert into public.feedback_responses (request_id, user_id, session_id, skier_id, glide)
  select id, user_id, session_id, skier_id, 3 from public.feedback_requests$$,
  'nobody signed in writes an answer directly');
select set_config('my.token', (select token from public.feedback_requests), true);

reset role;
select pg_temp.sign_in('00000000-0000-0000-0000-00000000000b');
select pg_temp.expect((select count(*) from public.feedback_requests) = 0, 'B cannot see A''s feedback links');
select pg_temp.expect_error($$insert into public.feedback_requests (session_id, skier_id)
  values ('00000000-0000-0000-0000-0000000000f5', '00000000-0000-0000-0000-0000000000f1')$$,
  'B cannot make a link for A''s wax job');

reset role;
select set_config('role', 'anon', true);
select pg_temp.expect((select status from public.feedback_view(current_setting('my.token'))) = 'open',
  'the link opens with no sign-in');
select pg_temp.expect((select status from public.feedback_view('not-a-real-token-at-all-xx')) = 'missing',
  'a made-up token shows nothing');
select pg_temp.expect(public.submit_feedback(current_setting('my.token'), 4::smallint, null, 'Fast') = 'saved',
  'the skier can answer through the link');
select pg_temp.expect(public.submit_feedback(current_setting('my.token'), 5::smallint, null, null) = 'used',
  'a link works once');
select pg_temp.expect(public.feedback_opt_out(current_setting('my.token')) = 'stopped', 'the skier can opt out');
reset role;
select pg_temp.expect((select glide_rating = 4 and status = 'completed' from public.wax_sessions
                       where id = '00000000-0000-0000-0000-0000000000f5'),
  'the answer becomes an unrated job''s rating');
select pg_temp.expect((select not feedback_consent from public.skiers where id = '00000000-0000-0000-0000-0000000000f1'),
  'opting out clears consent');
select pg_temp.sign_in('00000000-0000-0000-0000-00000000000b');
select pg_temp.expect((select count(*) from public.feedback_responses) = 0, 'B cannot read A''s feedback answers');

-- ------------------------------------------- feedback about the app
-- B is not an admin; A was made one above.
insert into public.app_feedback (page, kind, about, message) values ('today', 'idea', 'Weather', 'More wind');
select pg_temp.expect((select count(*) from public.app_feedback) = 0, 'someone who is not an admin cannot read feedback, even their own');
select pg_temp.expect_error($$insert into public.app_feedback (user_id, page, kind, message)
  values ('00000000-0000-0000-0000-00000000000a', 'today', 'idea', 'x')$$, 'nobody can send feedback as someone else');
select pg_temp.expect_error($$insert into public.app_feedback (email, page, kind, message)
  values ('a@example.test', 'today', 'idea', 'x')$$, 'nobody can write the sender''s email');
select pg_temp.expect_error($$update public.app_feedback set message = 'x'$$, 'nobody can change feedback once sent');
delete from public.app_feedback;
update public.profiles set feedback_link = false where id = '00000000-0000-0000-0000-00000000000b';
select pg_temp.expect((select feedback_link = false from public.profiles), 'B can turn the feedback link off');
reset role;
select pg_temp.expect((select user_id = '00000000-0000-0000-0000-00000000000b' from public.app_feedback),
  'the database names the sender, and only an admin can delete');
select pg_temp.sign_in('00000000-0000-0000-0000-00000000000a');
select pg_temp.expect((select count(*) from public.app_feedback) = 1, 'an admin can read feedback');
delete from public.app_feedback;
select pg_temp.expect((select count(*) from public.app_feedback) = 0, 'an admin can delete feedback');
select pg_temp.expect((select skiers >= 1 and organizations = 0 and email = 'a@example.test' from public.admin_usage()
                       where user_id = '00000000-0000-0000-0000-00000000000a'),
  'an admin can see how much an account has, archived organizations left out');
select pg_temp.expect((select count(*) from public.admin_usage() where user_id = '00000000-0000-0000-0000-00000000000b') = 1,
  'an admin sees every account''s counts');
reset role;
select pg_temp.sign_in('00000000-0000-0000-0000-00000000000b');
select pg_temp.expect_error($$select * from public.admin_usage()$$, 'someone who is not an admin cannot see usage');

-- ------------------------------------------------------ account plans
select pg_temp.expect_error($$insert into public.account_plans (user_id, free)
  values ('00000000-0000-0000-0000-00000000000b', true)$$, 'nobody can make their own account free');
select pg_temp.sign_in('00000000-0000-0000-0000-00000000000a');
insert into public.account_plans (user_id, free) values
  ('00000000-0000-0000-0000-00000000000a', true), ('00000000-0000-0000-0000-00000000000b', false);
update public.account_plans set free = true where user_id = '00000000-0000-0000-0000-00000000000b';
select pg_temp.expect((select count(*) from public.account_plans where free) = 2, 'an admin can make an account free and read every plan');
select pg_temp.expect_error($$update public.account_plans set plan = 'shop'$$, 'even an admin cannot set a paid plan');
select pg_temp.expect_error($$delete from public.account_plans$$, 'nobody can delete a plan');
select pg_temp.sign_in('00000000-0000-0000-0000-00000000000b');
select pg_temp.expect((select count(*) from public.account_plans) = 1, 'someone who is not an admin reads only their own plan');
update public.account_plans set free = false;
select pg_temp.expect((select free from public.account_plans), 'someone who is not an admin cannot change their plan');

-- ------------------------------------------------------ payments
select pg_temp.expect((select mode from public.payment_settings) = 'off', 'payments start switched off, and anyone signed in can read that');
update public.payment_settings set mode = 'on';
select pg_temp.expect((select mode from public.payment_settings) = 'off', 'someone who is not an admin cannot switch payments on');
select pg_temp.expect_error($$select public.record_subscription('sub_x', auth.uid(), 'cus_x', 'shop', 'active', true, now(), null, now())$$,
  'nobody signed in can record a subscription');
select pg_temp.expect_error($$insert into public.payment_subscriptions (id, user_id, customer_id, plan, status, live, paid_until, seen_at)
  values ('sub_x', auth.uid(), 'cus_x', 'shop', 'active', true, now(), now())$$, 'nobody signed in can give themselves a subscription');
select pg_temp.sign_in('00000000-0000-0000-0000-00000000000a');
update public.payment_settings set mode = 'admin';
select pg_temp.expect((select mode from public.payment_settings) = 'admin', 'an admin can move the payments switch');
select pg_temp.expect_error($$select public.record_subscription('sub_x', auth.uid(), 'cus_x', 'shop', 'active', true, now(), null, now())$$,
  'even an admin cannot record a subscription');
update public.payment_settings set mode = 'off';
reset role;
set local role service_role;
select public.record_subscription('sub_t', '00000000-0000-0000-0000-00000000000b', 'cus_b', 'shop', 'active', false, now() + interval '1 year', null, now());
select pg_temp.expect((select plan from public.account_plans where user_id = '00000000-0000-0000-0000-00000000000b') = 'trial',
  'a test purchase is recorded but never counts as a plan');
select public.record_subscription('sub_1', '00000000-0000-0000-0000-00000000000b', 'cus_b', 'individual', 'active', true, now() + interval '1 year', null, now());
select public.record_subscription('sub_2', '00000000-0000-0000-0000-00000000000b', 'cus_b', 'club', 'past_due', true, now() + interval '1 year', null, now());
select pg_temp.expect((select plan from public.account_plans where user_id = '00000000-0000-0000-0000-00000000000b') = 'club',
  'the plan is the largest being paid for, a card being retried included');
select public.record_subscription('sub_2', '00000000-0000-0000-0000-00000000000b', 'cus_b', 'club', 'canceled', true, now(), now(), now() + interval '1 minute');
select public.record_subscription('sub_2', '00000000-0000-0000-0000-00000000000b', 'cus_b', 'club', 'active', true, now(), null, now());
select pg_temp.expect((select plan from public.account_plans where user_id = '00000000-0000-0000-0000-00000000000b') = 'individual'
  and (select status from public.payment_subscriptions where id = 'sub_2') = 'canceled', 'a late, older report is ignored');
select public.record_subscription('sub_1', '00000000-0000-0000-0000-00000000000b', 'cus_b', 'individual', 'canceled', true, now(), now(), now() + interval '1 minute');
select pg_temp.expect((select plan from public.account_plans where user_id = '00000000-0000-0000-0000-00000000000b') = 'trial',
  'with nothing paid for, there is no paid plan');
select public.record_subscription('sub_g', gen_random_uuid(), 'cus_g', 'shop', 'active', true, now(), null, now());
select pg_temp.expect((select user_id is null from public.payment_subscriptions where id = 'sub_g'), 'one whose account is gone is still kept');
reset role;
select pg_temp.sign_in('00000000-0000-0000-0000-00000000000b');
select pg_temp.expect((select count(*) from public.payment_subscriptions) = 3, 'someone reads only their own subscriptions');

-- ------------------------------------------------- external sources
select pg_temp.expect((select count(*) from public.external_sources) = 0 and (select count(*) from public.source_checks) = 0,
  'someone who is not an admin cannot read the sources or their checks');
update public.external_sources set notes = 'x';
select pg_temp.expect_error($$insert into public.source_checks (source_id, checked_on)
  values ('00000000-0000-0000-0000-000000000001', '2026-12-01')$$, 'someone who is not an admin cannot record a check');
select pg_temp.sign_in('00000000-0000-0000-0000-00000000000a');
select pg_temp.expect((select count(*) from public.external_sources) > 20 and (select count(*) from public.external_sources where notes = 'x') = 0,
  'an admin reads the sources, and nobody else changed them');
update public.external_sources set notes = 'Read', urls = array['https://example.com/a', 'https://example.com/b'] where name = 'Swix';
select pg_temp.expect((select notes = 'Read' from public.external_sources where name = 'Swix'), 'an admin can edit a source');
select pg_temp.expect_error($$update public.external_sources set urls = array['javascript:alert(1)'] where name = 'Swix'$$, 'a link must be https');
select pg_temp.expect_error($$update public.external_sources set name = 'x' where name = 'Swix'$$, 'an admin cannot rename a source');
insert into public.source_checks (source_id, checked_on, changes) select id, '2026-12-20', 'Test' from public.external_sources where name = 'Swix';
select pg_temp.expect((select count(*) from public.source_checks where changes = 'Test') = 1, 'an admin can record a check');
delete from public.source_checks where changes = 'Test';
select pg_temp.expect((select count(*) from public.source_checks where changes = 'Test') = 0, 'an admin can delete a check');
select pg_temp.sign_in('00000000-0000-0000-0000-00000000000b');

-- ------------------------------------------------------- trial limits
-- C and D are new accounts, so what A and B made above does not count.
reset role;
insert into public.signup_invites (email) values ('c@example.test'), ('d@example.test');
insert into auth.users (id, email, created_at) values
  ('00000000-0000-0000-0000-00000000000c', 'c@example.test', now()),
  ('00000000-0000-0000-0000-00000000000d', 'd@example.test', now());
insert into public.products (id, brand_id, name, category)
  select ('00000000-0000-0000-0001-0000000000' || n)::uuid, '00000000-0000-0000-0000-0000000000b1', 'Limit wax ' || n,
    case when n < 30 then 'hydrocarbon' when n < 50 then 'hardwax' else 'base_cleaner' end
  from generate_series(20, 53) n;
create function pg_temp.wax(n int) returns uuid language sql as $$ select ('00000000-0000-0000-0001-0000000000' || n)::uuid $$;

select pg_temp.sign_in('00000000-0000-0000-0000-00000000000c');
select pg_temp.expect(public.my_plan() = '{"limited": false}'::jsonb, 'with the limits switched off nobody is limited');
insert into public.skis (user_id, name, technique, code) select auth.uid(), 'Pair ' || n, 'skate', '222222' from generate_series(1, 3) n;
select pg_temp.expect((select count(distinct code) = 3 and bool_and(code ~ '^[2-9A-Z]{6}$' and code <> '222222') from public.skis), 'each pair gets its own Ski ID, whatever was sent');
select pg_temp.expect_error($$update public.skis set code = '222222'$$, 'a Ski ID never changes');
delete from public.skis;
select pg_temp.expect_error($$select limits_from from public.plan_settings$$, 'nobody signed in can read the limits switch');
select pg_temp.expect_error($$update public.plan_settings set limits_from = null$$, 'nobody signed in can switch the limits off');
select pg_temp.expect_error($$select * from public.plan_state('00000000-0000-0000-0000-00000000000a')$$, 'nobody can ask about another account''s plan');

reset role;
update public.plan_settings set limits_from = now() - interval '1 day';
select pg_temp.sign_in('00000000-0000-0000-0000-00000000000c');
insert into public.skis (user_id, name, technique) values (auth.uid(), 'One', 'skate'), (auth.uid(), 'Two', 'classic');
select pg_temp.expect_error($$insert into public.skis (user_id, name, technique) values (auth.uid(), 'Three', 'skate')$$, 'a trial holds two pairs of skis');
update public.skis set notes = 'Still editable' where name = 'One';
select pg_temp.expect((select notes from public.skis where name = 'One') = 'Still editable', 'a pair can be changed at the limit');
insert into public.skiers (user_id, name) values (auth.uid(), 'Kid A.');
select pg_temp.expect_error($$insert into public.skiers (user_id, name) values (auth.uid(), 'Kid B.')$$, 'a trial holds one added skier');
select pg_temp.expect_error($$insert into public.user_products (user_id, product_id) select auth.uid(), pg_temp.wax(n) from generate_series(20, 22) n$$, 'three glide waxes in one go are refused');
insert into public.user_products (user_id, product_id) select auth.uid(), pg_temp.wax(n) from unnest(array[20, 21, 30, 31, 50, 51, 52]) n;
select pg_temp.expect((select count(*) from public.user_products) = 7, 'two glide, two grip and any number of cleaners fit');
select pg_temp.expect_error($$insert into public.user_products (user_id, product_id) values (auth.uid(), pg_temp.wax(22))$$, 'a third glide wax is refused');
select pg_temp.expect_error($$insert into public.user_products (user_id, product_id) values (auth.uid(), pg_temp.wax(32))$$, 'a third grip wax is refused');
select pg_temp.expect_error($$insert into public.products (brand_id, name, category, created_by) values ('00000000-0000-0000-0000-0000000000b1', 'Typed', 'klister', auth.uid())$$, 'a typed-in wax past the limit is refused before it is saved');
insert into public.user_products (user_id, product_id) values (auth.uid(), pg_temp.wax(20)) on conflict (user_id, product_id) do nothing;
select pg_temp.expect((public.my_plan() -> 'used') = '{"skis": 2, "grip": 2, "glide": 2, "skiers": 1}'::jsonb, 'my_plan counts what is used');
insert into public.wax_sessions (user_id, technique, status) select auth.uid(), 'skate', 'planned' from generate_series(1, 6);
select pg_temp.expect((select count(*) from public.wax_sessions) = 6, 'a trial may record any number of wax jobs');

-- A club's or shop's trial is larger.
select pg_temp.sign_in('00000000-0000-0000-0000-00000000000d');
insert into public.organizations (name, kind) values ('Trial Club', 'club');
insert into public.skiers (user_id, name) select auth.uid(), 'Skier ' || n from generate_series(1, 5) n;
select pg_temp.expect_error($$insert into public.skiers (user_id, name) values (auth.uid(), 'Skier 6')$$, 'a club trial holds five skiers');
insert into public.skis (user_id, name, technique) select auth.uid(), 'Pair ' || n, 'skate' from generate_series(1, 5) n;
select pg_temp.expect_error($$insert into public.skis (user_id, name, technique) values (auth.uid(), 'Pair 6', 'skate')$$, 'a club trial holds five pairs of skis');
insert into public.user_products (user_id, product_id) select auth.uid(), pg_temp.wax(n) from generate_series(20, 29) n;
select pg_temp.expect_error($$insert into public.user_products (user_id, product_id) values (auth.uid(), pg_temp.wax(30))$$, 'a club trial holds ten glide and grip waxes together');

-- Free, paid and admin accounts have no limits.
reset role;
insert into public.account_plans (user_id, free) values ('00000000-0000-0000-0000-00000000000d', true);
insert into public.account_plans (user_id, plan) values ('00000000-0000-0000-0000-00000000000c', 'individual');
select pg_temp.sign_in('00000000-0000-0000-0000-00000000000d');
insert into public.skiers (user_id, name) values (auth.uid(), 'Skier 6');
select pg_temp.expect(public.my_plan() = '{"limited": false}'::jsonb, 'a free account has no limits');
select pg_temp.sign_in('00000000-0000-0000-0000-00000000000c');
insert into public.skis (user_id, name, technique) values (auth.uid(), 'Three', 'skate');
insert into public.user_products (user_id, product_id) select auth.uid(), pg_temp.wax(n) from generate_series(22, 29) n;
select pg_temp.expect((select count(*) from public.skis) = 3, 'a paid plan has no limit on skis or waxes');
select pg_temp.expect_error($$insert into public.skiers (user_id, name) values (auth.uid(), 'Kid B.')$$, 'an Individual plan holds you and one more skier');
select pg_temp.expect_error($$update public.account_plans set plan = 'shop'$$, 'nobody can give themselves a larger plan');
select pg_temp.expect_error($$update public.account_plans set renews = false, lapsed_at = null$$, 'nor change when it renews or lapsed');
reset role; update public.account_plans set plan = 'family' where user_id = '00000000-0000-0000-0000-00000000000c';
select pg_temp.sign_in('00000000-0000-0000-0000-00000000000c');
insert into public.skiers (user_id, name) select auth.uid(), 'Kid ' || n from generate_series(2, 5) n;
select pg_temp.expect_error($$insert into public.skiers (user_id, name) values (auth.uid(), 'Kid 6')$$, 'a Family plan holds six people: you and five more');
reset role; update public.account_plans set plan = 'club' where user_id = '00000000-0000-0000-0000-00000000000c';
select pg_temp.sign_in('00000000-0000-0000-0000-00000000000c');
insert into public.skiers (user_id, name) select auth.uid(), 'Club ' || n from generate_series(6, 100) n;
select pg_temp.expect_error($$insert into public.skiers (user_id, name) values (auth.uid(), 'Club 101')$$, 'the smaller Club plan holds 100 skiers');
reset role; update public.account_plans set plan = 'individual' where user_id = '00000000-0000-0000-0000-00000000000c';
select pg_temp.sign_in('00000000-0000-0000-0000-00000000000c');
update public.skiers set usual_technique = 'skate' where name = 'Club 100';
select pg_temp.expect((select count(*) from public.skiers) = 100, 'a smaller plan takes nobody away');
reset role; update public.account_plans set plan = 'shop' where user_id = '00000000-0000-0000-0000-00000000000c';
select pg_temp.sign_in('00000000-0000-0000-0000-00000000000c');
insert into public.skiers (user_id, name) values (auth.uid(), 'Shop 101');
select pg_temp.expect(public.my_plan() = '{"limited": false}'::jsonb, 'a Shop plan has no limits');

-- An organization is kept while its plan will be charged again.
insert into public.organizations (id, name, kind, archived_at) values ('00000000-0000-0000-00ff-000000000001', 'Paid Shop', 'shop', now());
reset role; update public.account_plans set renews = true where user_id = '00000000-0000-0000-0000-00000000000c';
select pg_temp.sign_in('00000000-0000-0000-0000-00000000000c');
delete from public.organizations;
select pg_temp.expect((select count(*) from public.organizations) = 1, 'the last organization of a plan being paid for cannot be deleted');
insert into public.organizations (id, name, kind) values ('00000000-0000-0000-00ff-000000000002', 'Second Shop', 'shop');
delete from public.organizations where id = '00000000-0000-0000-00ff-000000000001';
select pg_temp.expect((select count(*) from public.organizations) = 1, 'but it can when another is in use');
update public.organizations set archived_at = now();
reset role; update public.account_plans set renews = false where user_id = '00000000-0000-0000-0000-00000000000c';
select pg_temp.sign_in('00000000-0000-0000-0000-00000000000c');
delete from public.organizations;
select pg_temp.expect((select count(*) from public.organizations) = 0, 'and once the plan is cancelled');
select pg_temp.sign_in('00000000-0000-0000-0000-00000000000a');
select pg_temp.expect(public.my_plan() = '{"limited": false}'::jsonb, 'an admin has no limits');

-- Six months on: read only, but a session under way can be finished.
reset role;
delete from public.account_plans where user_id = '00000000-0000-0000-0000-00000000000c';
update public.plan_settings set limits_from = now() - interval '7 months';
select pg_temp.sign_in('00000000-0000-0000-0000-00000000000c');
select pg_temp.expect(not (public.my_plan() ->> 'read_only')::boolean, 'someone who joined later has their own six months');
reset role;
update auth.users set created_at = now() - interval '8 months' where id = '00000000-0000-0000-0000-00000000000c';
select pg_temp.sign_in('00000000-0000-0000-0000-00000000000c');
select pg_temp.expect((public.my_plan() ->> 'read_only')::boolean, 'after six months the trial is read only');
reset role; set local role service_role;
select public.record_subscription('sub_c', '00000000-0000-0000-0000-00000000000c', 'cus_c', 'family', 'active', true, now(), null, now());
select pg_temp.expect((select plan = 'family' and renews and lapsed_plan is null from public.account_plans where user_id = '00000000-0000-0000-0000-00000000000c'), 'paying ends read only');
select public.record_subscription('sub_c', '00000000-0000-0000-0000-00000000000c', 'cus_c', 'family', 'active', true, now(), now(), now());
select pg_temp.expect((select plan = 'family' and not renews from public.account_plans where user_id = '00000000-0000-0000-0000-00000000000c'), 'cancelled, the plan runs out its year');
select public.record_subscription('sub_c', '00000000-0000-0000-0000-00000000000c', 'cus_c', 'family', 'canceled', true, now(), now(), now());
reset role;
select pg_temp.sign_in('00000000-0000-0000-0000-00000000000c');
select pg_temp.expect((public.my_plan() ->> 'read_only')::boolean and public.my_plan() ->> 'lapsed_plan' = 'family', 'a plan that lapses is read only at once, and is named');
delete from public.skis;
select pg_temp.expect_error($$insert into public.skis (user_id, name, technique) values (auth.uid(), 'New', 'skate')$$, 'read only adds no skis, even below the limit');
select pg_temp.expect_error($$insert into public.wax_sessions (user_id, technique, status) values (auth.uid(), 'skate', 'planned')$$, 'read only adds no wax job');
select pg_temp.expect_error($$select public.save_wax_session(null, '{"technique": "skate"}', null, '[]')$$, 'nor through save_wax_session');
select pg_temp.expect_error($$insert into public.learn_notes (section, title, body) values ('glide', 'New', 'New')$$, 'read only adds no note');
select pg_temp.expect_error($$insert into public.trips (name) values ('New')$$, 'read only adds no trip');
insert into public.conditions (user_id, observed_at, source) values (auth.uid(), now(), 'observed');
update public.wax_sessions set glide_rating = 4, status = 'completed';
select pg_temp.expect((select count(*) from public.wax_sessions where glide_rating = 4) = 6, 'read only can still rate a session and its conditions');

-- ---------------------------------------------------------------- anon
reset role;
select set_config('role', 'anon', true);
select pg_temp.expect_error($$select 1 from public.products limit 1$$,
  'a signed-out visitor cannot read the catalogue');
select pg_temp.expect_error($$select 1 from public.skiers limit 1$$,
  'a signed-out visitor cannot read skiers');
select pg_temp.expect_error($$select 1 from public.saved_filters limit 1$$,
  'a signed-out visitor cannot read saved filters');
select pg_temp.expect_error($$select 1 from public.wax_session_list limit 1$$,
  'a signed-out visitor cannot read the history list');
select pg_temp.expect_error($$select 1 from public.signup_invites limit 1$$,
  'a signed-out visitor cannot read invitations');
select pg_temp.expect_error($$select 1 from public.learn_notes limit 1$$,
  'a signed-out visitor cannot read waxing notes');
select pg_temp.expect_error($$select 1 from public.device_forecasts limit 1$$,
  'a signed-out visitor cannot read device forecasts');
select pg_temp.expect_error($$select 1 from public.wax_boxes limit 1$$,
  'a signed-out visitor cannot read wax boxes');
select pg_temp.expect_error($$select 1 from public.wax_box_items limit 1$$,
  'a signed-out visitor cannot read what is in a wax box');
select pg_temp.expect_error($$select 1 from public.organizations limit 1$$,
  'a signed-out visitor cannot read organizations');
select pg_temp.expect_error($$select 1 from public.skier_organizations limit 1$$,
  'a signed-out visitor cannot read organization members');
select pg_temp.expect_error($$select 1 from public.trips limit 1$$,
  'a signed-out visitor cannot read trips');
select pg_temp.expect_error($$select 1 from public.trip_skiers limit 1$$,
  'a signed-out visitor cannot read who is on a trip');
select pg_temp.expect_error($$select 1 from public.organization_staff limit 1$$,
  'a signed-out visitor cannot read staff');
select pg_temp.expect_error($$select 1 from public.feedback_requests limit 1$$,
  'a signed-out visitor cannot read feedback links');
select pg_temp.expect_error($$select 1 from public.feedback_responses limit 1$$,
  'a signed-out visitor cannot read feedback answers');
select pg_temp.expect_error($$select 1 from public.app_feedback limit 1$$,
  'a signed-out visitor cannot read app feedback');
select pg_temp.expect_error($$select 1 from public.account_plans limit 1$$,
  'a signed-out visitor cannot read account plans');
select pg_temp.expect_error($$select 1 from public.payment_settings limit 1$$,
  'a signed-out visitor cannot read the payments switch');
select pg_temp.expect_error($$select 1 from public.payment_subscriptions limit 1$$,
  'a signed-out visitor cannot read subscriptions');
select pg_temp.expect_error($$select public.my_plan()$$,
  'a signed-out visitor has no plan to ask about');
select pg_temp.expect_error($$select * from public.admin_usage()$$,
  'a signed-out visitor cannot see usage');

-- ------------------------------------------------------ ski labels
-- A is an admin here (above); B is not.
reset role;
update public.plan_settings set limits_from = null;
insert into public.conditions (id, user_id, source, air_temp_c, snow_temp_c, snow_type)
  values ('00000000-0000-0000-00ff-0000000000c1', '00000000-0000-0000-0000-00000000000a', 'forecast', -7, -9, 'fine_grained');
insert into public.wax_sessions (id, user_id, occurred_at, technique, mode, waxed_at, status, forecast_conditions_id) values
  ('00000000-0000-0000-00ff-0000000000b1', '00000000-0000-0000-0000-00000000000a', now() + interval '3 days', 'skate', 'recreational', now(), 'planned', '00000000-0000-0000-00ff-0000000000c1'),
  ('00000000-0000-0000-00ff-0000000000b2', '00000000-0000-0000-0000-00000000000a', now(), 'skate', 'recreational', now(), 'planned', null),
  ('00000000-0000-0000-00ff-0000000000b3', '00000000-0000-0000-0000-00000000000b', now(), 'skate', 'recreational', now(), 'planned', null);
insert into public.wax_session_layers (user_id, session_id, zone, position, layer_role, custom_product)
  values ('00000000-0000-0000-0000-00000000000a', '00000000-0000-0000-00ff-0000000000b1', 'glide', 1, 'temperature', 'Secret blue');
insert into public.organizations (id, user_id, name, website) values
  ('00000000-0000-0000-00ff-0000000000a1', '00000000-0000-0000-0000-00000000000a', 'Label shop A', 'https://shop.example.com'),
  ('00000000-0000-0000-00ff-0000000000a2', '00000000-0000-0000-0000-00000000000b', 'Label shop B', null);
insert into public.app_admins (user_id) values ('00000000-0000-0000-0000-00000000000a') on conflict do nothing;
delete from public.app_admins where user_id = '00000000-0000-0000-0000-00000000000b';
select pg_temp.sign_in('00000000-0000-0000-0000-00000000000a');
insert into public.ski_labels (session_id, organization_id, initials) values ('00000000-0000-0000-00ff-0000000000b1', '00000000-0000-0000-00ff-0000000000a1', 'A.S.');
select set_config('my.code', (select code from public.ski_labels), true);
select pg_temp.expect(length(current_setting('my.code')) = 11, 'an admin can make a ski label, and its code is made for it');
select pg_temp.expect_error($$insert into public.ski_labels (code, session_id, organization_id, initials)
  values ('abcdefghijk', '00000000-0000-0000-00ff-0000000000b2', '00000000-0000-0000-00ff-0000000000a1', 'A.S.')$$, 'nobody can choose a label''s code');
select pg_temp.expect_error($$insert into public.ski_labels (session_id, organization_id, initials)
  values ('00000000-0000-0000-00ff-0000000000b2', '00000000-0000-0000-00ff-0000000000a1', 'Anna S.')$$, 'a label takes initials, not a name');
select pg_temp.expect_error($$insert into public.ski_labels (session_id, organization_id, initials)
  values ('00000000-0000-0000-00ff-0000000000b2', '00000000-0000-0000-00ff-0000000000a2', 'A.S.')$$, 'A cannot put B''s shop on a label');
select pg_temp.expect_error($$insert into public.ski_labels (session_id, organization_id, initials)
  values ('00000000-0000-0000-00ff-0000000000b3', '00000000-0000-0000-00ff-0000000000a1', 'A.S.')$$, 'A cannot make a label for B''s wax job');
select pg_temp.expect_error($$update public.ski_labels set session_id = '00000000-0000-0000-00ff-0000000000b2'$$, 'a label stays on its wax job');
select pg_temp.expect_error($$update public.organizations set website = 'javascript:alert(1)' where id = '00000000-0000-0000-00ff-0000000000a1'$$, 'a website is a web address');

reset role;
select set_config('request.jwt.claims', '{}', true), set_config('request.jwt.claim.sub', '', true);
select set_config('role', 'anon', true);
select pg_temp.expect(public.label_view(current_setting('my.code')) #>> '{layers,0,wax}' = 'Secret blue'
  and public.label_view(current_setting('my.code')) #>> '{conditions,air_temp_c}' = '-7.0', 'anyone with the code sees the waxes and the conditions');
select pg_temp.expect(not (public.label_view(current_setting('my.code')) ->> 'mine')::boolean, 'a signed-out visitor is not the maker');
select pg_temp.expect(public.label_view('AAAAAAAAAAA') is null, 'a wrong code shows nothing');
select pg_temp.expect_error($$select 1 from public.ski_labels limit 1$$, 'a signed-out visitor cannot read ski labels');

reset role;
select pg_temp.sign_in('00000000-0000-0000-0000-00000000000a');
update public.ski_labels set wax_private = true;
select pg_temp.expect(public.label_view(current_setting('my.code')) #>> '{layers,0,wax}' = 'Secret blue', 'the maker still sees a private wax');

reset role;
select pg_temp.sign_in('00000000-0000-0000-0000-00000000000b');
select pg_temp.expect(public.label_view(current_setting('my.code'))::text not like '%Secret%', 'another account is not sent a private wax');
select pg_temp.expect((select count(*) from public.ski_labels) = 0, 'B cannot see A''s labels');
select pg_temp.expect_error($$insert into public.ski_labels (session_id, organization_id, initials)
  values ('00000000-0000-0000-00ff-0000000000b3', '00000000-0000-0000-00ff-0000000000a2', 'B.B.')$$, 'an account not ticked for labels cannot make one');

-- The customer's one rating: refused until the maker is a shop, then once, then never changed.
select pg_temp.expect(public.label_view(current_setting('my.code')) ->> 'rating' = 'off'
  and public.label_rate(current_setting('my.code'), 4::smallint, null, null, null, null, null, null) = 'off', 'only a shop''s label takes a rating');
reset role;
insert into public.account_plans (user_id, shop) values ('00000000-0000-0000-0000-00000000000a', true) on conflict (user_id) do update set shop = true;
select pg_temp.sign_in('00000000-0000-0000-0000-00000000000a');
select pg_temp.expect(public.label_rate(current_setting('my.code'), 5::smallint, null, null, null, null, null, null) = 'own', 'a shop cannot rate its own wax job');
select pg_temp.expect_error($$insert into public.label_ratings (session_id, user_id, glide) values ('00000000-0000-0000-00ff-0000000000b1', '00000000-0000-0000-0000-00000000000a', 5)$$, 'nor write a rating itself');
-- An older rating, which the customer's must replace.
update public.wax_sessions set glide_rating = 1 where id = '00000000-0000-0000-00ff-0000000000b1';
reset role;
select set_config('request.jwt.claims', '{}', true), set_config('request.jwt.claim.sub', '', true);
select set_config('role', 'anon', true);
select pg_temp.expect(public.label_view(current_setting('my.code')) ->> 'rating' = 'open', 'a visitor is offered the rating');
select pg_temp.expect(public.label_rate('AAAAAAAAAAA', 4::smallint, null, null, null, null, null, null) = 'missing', 'a wrong code rates nothing');
select pg_temp.expect(public.label_rate(current_setting('my.code'), 6::smallint, null, null, null, null, null, null) = 'invalid', 'a rating is 1 to 5');
select pg_temp.expect(public.label_rate(current_setting('my.code'), 4::smallint, null, null, current_date - 30, null, null, null) = 'day', 'never for a day before the waxing');
-- The air alone, typed by the customer: kept with no day or place, and never a snow figure without them.
savepoint typed;
select pg_temp.expect(public.label_rate(current_setting('my.code'), 4::smallint, 2::smallint, null, null, null, -7, -9) = 'saved', 'a visitor may give only the temperature');
reset role;
select pg_temp.expect((select air_temp_c = -7 and snow_temp_c is null from public.label_ratings where session_id = '00000000-0000-0000-00ff-0000000000b1'), 'and it is kept as their own figure');
rollback to savepoint typed;
select pg_temp.expect(public.label_rate(current_setting('my.code'), 4::smallint, 2::smallint, ' Fast ', current_date, 'Canmore', -6, -8) = 'saved', 'a visitor can rate once');
select pg_temp.expect(public.label_rate(current_setting('my.code'), 1::smallint, null, null, null, null, null, null) = 'done', 'and not again');
select pg_temp.expect(public.label_view(current_setting('my.code')) ->> 'rating' = 'done'
  and public.label_view(current_setting('my.code'))::text not like '%Fast%', 'the page says it is rated, never what was said');
select pg_temp.expect_error($$select 1 from public.label_ratings limit 1$$, 'a signed-out visitor cannot read ratings');
select pg_temp.expect_error($$select public.label_rating_state('00000000-0000-0000-00ff-0000000000b1')$$, 'nor ask about a wax job by its id');
reset role;
select pg_temp.sign_in('00000000-0000-0000-0000-00000000000a');
select pg_temp.expect((select glide = 4 and grip is null and comment = 'Fast' and place = 'Canmore' and air_temp_c = -6 from public.label_ratings), 'the shop reads the rating, with no grip where none was waxed');
select pg_temp.expect((select glide_rating = 4 and grip_rating is null from public.wax_sessions where id = '00000000-0000-0000-00ff-0000000000b1'), 'and it replaces the wax job''s older rating');
select pg_temp.expect_error($$update public.label_ratings set glide = 5$$, 'the shop cannot change a rating');
select pg_temp.expect_error($$delete from public.label_ratings$$, 'nor delete one');
delete from public.ski_labels where code = current_setting('my.code');
insert into public.ski_labels (session_id, organization_id, initials, wax_private) values ('00000000-0000-0000-00ff-0000000000b1', '00000000-0000-0000-00ff-0000000000a1', 'A.S.', true);
select pg_temp.expect((select public.label_view(code) ->> 'rating' from public.ski_labels) = 'done', 'a new label for the same wax job does not open it again');
select set_config('my.code', (select code from public.ski_labels), true);
reset role;
select pg_temp.sign_in('00000000-0000-0000-0000-00000000000b');
select pg_temp.expect((select count(*) from public.label_ratings) = 0, 'B cannot see A''s ratings');
delete from public.ski_labels;
select pg_temp.expect_error($$insert into public.account_plans (user_id, labels) values ('00000000-0000-0000-0000-00000000000b', true)$$, 'an account cannot tick itself for labels');
update public.account_plans set labels = true, scan = true;
select pg_temp.expect((select count(*) from public.account_plans where labels) = 0, 'nor change its own row to be ticked');
select pg_temp.expect_error($$insert into public.account_plans (user_id, shop) values ('00000000-0000-0000-0000-00000000000b', true)$$, 'an account cannot tick itself as a shop');
update public.account_plans set shop = true;
select pg_temp.expect((select count(*) from public.account_plans where shop) = 0, 'nor change its own row to be a shop');

reset role;
delete from public.account_plans where user_id = '00000000-0000-0000-0000-00000000000b';
select pg_temp.sign_in('00000000-0000-0000-0000-00000000000a');
insert into public.account_plans (user_id, labels) values ('00000000-0000-0000-0000-00000000000b', true);
select pg_temp.expect((select labels and not free and plan = 'trial' from public.account_plans where user_id = '00000000-0000-0000-0000-00000000000b'), 'an admin can tick an account for labels, and nothing else changes');
reset role;
select pg_temp.sign_in('00000000-0000-0000-0000-00000000000b');
insert into public.ski_labels (session_id, organization_id, initials) values ('00000000-0000-0000-00ff-0000000000b3', '00000000-0000-0000-00ff-0000000000a2', 'B.B.');
select pg_temp.expect((select count(*) from public.ski_labels) = 1, 'a ticked account can make a label for its own wax job');
reset role;
select pg_temp.sign_in('00000000-0000-0000-0000-00000000000a');
update public.account_plans set labels = false where user_id = '00000000-0000-0000-0000-00000000000b';
update public.account_plans set shop = true where user_id = '00000000-0000-0000-0000-00000000000b';
select pg_temp.expect((select shop and not labels and not free from public.account_plans where user_id = '00000000-0000-0000-0000-00000000000b'), 'an admin can tick an account as a shop, and nothing else changes');
reset role;
select pg_temp.sign_in('00000000-0000-0000-0000-00000000000b');
update public.ski_labels set initials = 'B.C.';
select pg_temp.expect((select initials from public.ski_labels) = 'B.C.', 'unticked, a label already made can still be changed');
delete from public.ski_labels;

-- One label for a pair (20261314000000): it shows the latest waxing, and who waxed, shortened.
reset role;
insert into public.skis (id, user_id, name, technique) values
  ('00000000-0000-0000-00ff-0000000000e1', '00000000-0000-0000-0000-00000000000a', 'Label pair A', 'skate'),
  ('00000000-0000-0000-00ff-0000000000e2', '00000000-0000-0000-0000-00000000000b', 'Label pair B', 'skate');
insert into public.skiers (id, user_id, name) values ('00000000-0000-0000-00ff-0000000000d9', '00000000-0000-0000-0000-00000000000a', 'New owner A');
insert into public.wax_sessions (id, user_id, ski_id, occurred_at, technique, mode, waxed_at, status, waxed_by, awaiting_ski) values
  ('00000000-0000-0000-00ff-0000000000b5', '00000000-0000-0000-0000-00000000000a', '00000000-0000-0000-00ff-0000000000e1', now() - interval '9 days', 'skate', 'recreational', now() - interval '9 days', 'completed', 'Fred Van Smith', true);
insert into public.wax_session_layers (user_id, session_id, zone, position, layer_role, custom_product)
  values ('00000000-0000-0000-0000-00000000000a', '00000000-0000-0000-00ff-0000000000b5', 'glide', 1, 'temperature', 'First wax');
select pg_temp.sign_in('00000000-0000-0000-0000-00000000000a');
insert into public.ski_labels (ski_id, organization_id, initials) values ('00000000-0000-0000-00ff-0000000000e1', '00000000-0000-0000-00ff-0000000000a1', 'A.P.');
select set_config('my.pair', (select code from public.ski_labels where ski_id is not null), true);
select pg_temp.expect_error($$insert into public.ski_labels (ski_id, organization_id, initials)
  values ('00000000-0000-0000-00ff-0000000000e1', '00000000-0000-0000-00ff-0000000000a1', 'A.P.')$$, 'a pair has one label');
select pg_temp.expect_error($$insert into public.ski_labels (ski_id, organization_id, initials)
  values ('00000000-0000-0000-00ff-0000000000e2', '00000000-0000-0000-00ff-0000000000a1', 'A.P.')$$, 'A cannot label B''s skis');
select pg_temp.expect_error($$insert into public.ski_labels (organization_id, initials) values ('00000000-0000-0000-00ff-0000000000a1', 'A.P.')$$, 'a label is for something');
select pg_temp.expect_error($$update public.ski_labels set ski_id = '00000000-0000-0000-00ff-0000000000e2'$$, 'a label stays on its pair');
select pg_temp.expect_error($$select public.label_session(null, '00000000-0000-0000-00ff-0000000000e1', '00000000-0000-0000-0000-00000000000a')$$, 'nobody asks for a pair''s wax job by its id');
reset role;
select set_config('request.jwt.claims', '{}', true), set_config('request.jwt.claim.sub', '', true);
select set_config('role', 'anon', true);
select pg_temp.expect(public.label_view(current_setting('my.pair')) #>> '{layers,0,wax}' = 'First wax'
  and public.label_view(current_setting('my.pair')) ->> 'waxed_by' = 'Fred S.'
  and public.label_view(current_setting('my.pair'))::text not like '%Van%'
  and public.label_view(current_setting('my.pair')) ->> 'job' is null, 'a pair''s label shows its wax job and the tech''s short name, never the id');
select pg_temp.expect(public.label_rate(current_setting('my.pair'), 5::smallint, null, null, null, null, null, null) = 'saved', 'and can be rated');
reset role;
-- Waxed again: a job saved for later and a later day change nothing, the new waxing does.
insert into public.wax_sessions (id, user_id, ski_id, occurred_at, technique, mode, waxed_at, status, awaiting_ski) values
  ('00000000-0000-0000-00ff-0000000000b6', '00000000-0000-0000-0000-00000000000a', '00000000-0000-0000-00ff-0000000000e1', now(), 'skate', 'recreational', null, 'planned', true);
select pg_temp.expect(public.label_view(current_setting('my.pair')) ->> 'rating' = 'done', 'a wax job not finished is not shown');
update public.wax_sessions set waxed_at = now(), status = 'completed' where id = '00000000-0000-0000-00ff-0000000000b6';
select pg_temp.expect(public.label_view(current_setting('my.pair')) ->> 'rating' = 'open'
  and public.label_view(current_setting('my.pair')) -> 'layers' = '[]'::jsonb
  and public.label_view(current_setting('my.pair')) ->> 'waxed_by' is null, 'waxed again, the same label shows the new wax job and may be rated');
select pg_temp.expect(public.label_rate(current_setting('my.pair'), 2::smallint, null, null, null, null, null, null) = 'saved', 'the new waxing is rated');
select pg_temp.expect((select glide from public.label_ratings where session_id = '00000000-0000-0000-00ff-0000000000b5') = 5
  and (select glide from public.label_ratings where session_id = '00000000-0000-0000-00ff-0000000000b6') = 2, 'each waxing keeps its own rating');
update public.skis set skier_id = '00000000-0000-0000-00ff-0000000000d9' where id = '00000000-0000-0000-00ff-0000000000e1';
select pg_temp.expect(public.label_view(current_setting('my.pair')) is null, 'a pair that changes hands keeps no label');

-- The shop's own numbers (step 3): the account's alone, never on the public page.
reset role;
select pg_temp.sign_in('00000000-0000-0000-0000-00000000000a');
insert into public.skiers (id, user_id, name) values ('00000000-0000-0000-00ff-0000000000d1', '00000000-0000-0000-0000-00000000000a', 'Number skier A');
insert into public.skier_organizations (skier_id, organization_id, customer_id)
  values ('00000000-0000-0000-00ff-0000000000d1', '00000000-0000-0000-00ff-0000000000a1', 'CUST-0042');
update public.wax_sessions set transaction_no = 'TXN-0099', skier_id = '00000000-0000-0000-00ff-0000000000d1' where id = '00000000-0000-0000-00ff-0000000000b1';
select pg_temp.expect((select transaction_no from public.wax_sessions where id = '00000000-0000-0000-00ff-0000000000b1') = 'TXN-0099'
  and (select customer_id from public.skier_organizations where skier_id = '00000000-0000-0000-00ff-0000000000d1') = 'CUST-0042', 'A can keep a customer ID and a transaction number');
select pg_temp.expect_error($$update public.wax_sessions set transaction_no = '  ' where id = '00000000-0000-0000-00ff-0000000000b1'$$, 'a blank transaction number is refused');
select pg_temp.expect_error($$update public.skier_organizations set customer_id = repeat('1', 61) where skier_id = '00000000-0000-0000-00ff-0000000000d1'$$, 'a customer ID stops at 60 characters');
select pg_temp.expect(public.label_view(current_setting('my.code'))::text !~ '(CUST|TXN)-', 'the label''s page is not sent the numbers, even for its maker');
reset role;
select pg_temp.sign_in('00000000-0000-0000-0000-00000000000b');
select pg_temp.expect((select count(*) from public.wax_sessions where transaction_no is not null) = 0
  and (select count(*) from public.skier_organizations where customer_id is not null) = 0, 'B cannot see A''s numbers');
update public.wax_sessions set transaction_no = 'X' where id = '00000000-0000-0000-00ff-0000000000b1';
update public.skier_organizations set customer_id = 'X' where skier_id = '00000000-0000-0000-00ff-0000000000d1';
reset role;
select pg_temp.expect((select transaction_no from public.wax_sessions where id = '00000000-0000-0000-00ff-0000000000b1') = 'TXN-0099'
  and (select customer_id from public.skier_organizations where skier_id = '00000000-0000-0000-00ff-0000000000d1') = 'CUST-0042', 'B cannot change A''s numbers');

reset role;
select set_config('request.jwt.claims', '{}', true), set_config('request.jwt.claim.sub', '', true);
select set_config('role', 'anon', true);
select pg_temp.expect(public.label_view(current_setting('my.code'))::text !~ '(CUST|TXN)-', 'nor is anyone who scans it');
select pg_temp.expect(public.label_view(current_setting('my.code')) is not null
  and public.label_view(current_setting('my.code'))::text not like '%Secret%', 'a signed-out visitor is not sent a private wax, and B could not delete the label');

reset role;
select pg_temp.sign_in('00000000-0000-0000-0000-00000000000a');
update public.wax_sessions set awaiting_ski = true where id = '00000000-0000-0000-00ff-0000000000b1';
select pg_temp.expect(public.label_view(current_setting('my.code')) -> 'conditions' = 'null'::jsonb
  and public.label_view(current_setting('my.code')) -> 'ski_day' = 'null'::jsonb, 'a wax job with no day chosen shows no conditions');
-- A shop's own two answers (step 2 of shop accounts), in place of a day and a place.
update public.wax_sessions set expected_temp_c = -8, hot_box = true where id = '00000000-0000-0000-00ff-0000000000b1';
select pg_temp.expect((public.label_view(current_setting('my.code')) ->> 'expected_temp_c')::numeric = -8
  and (public.label_view(current_setting('my.code')) ->> 'hot_box')::boolean, 'the label''s page is sent the temperature waxed for, and the Hot Box');
select pg_temp.expect_error($$update public.wax_sessions set expected_temp_c = -80 where id = '00000000-0000-0000-00ff-0000000000b1'$$, 'an impossible temperature is refused');
delete from public.wax_sessions where id = '00000000-0000-0000-00ff-0000000000b1';
select pg_temp.expect(public.label_view(current_setting('my.code')) is null, 'deleting the wax job switches its label off');

-- Row Level Security does not stop a TRUNCATE, and hosted Supabase grants it on a
-- new table, so no table may leave it (or REFERENCES or TRIGGER) with a user.
reset role;
do $$
declare left_over text;
begin
  select string_agg(distinct c.relname, ', ') into left_over
  from pg_class c, unnest(array['anon', 'authenticated']) r, unnest(array['TRUNCATE', 'REFERENCES', 'TRIGGER']) p
  where c.relnamespace = 'public'::regnamespace and c.relkind in ('r', 'p', 'v') and has_table_privilege(r, c.oid, p);
  if left_over is not null then
    raise exception 'FAIL: leftover default permissions on %', left_over;
  end if;
  raise notice 'ok: no table keeps the default truncate, references or trigger permissions';
end $$;

rollback;
