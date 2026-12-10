-- Part 3 of the owner's 10 December spec: skier feedback by link, with no
-- sign-in, and an organization's logo to show on that page.
--
-- A link is a feedback_requests row: an unguessable token for one wax job of
-- one skier, open 14 days, used once. Only the account that waxed sees its
-- rows. The public page never reads a table: it calls three security definer
-- functions with the token (feedback_view, submit_feedback, feedback_opt_out),
-- each of which checks it and touches only that one job and skier.
--
-- The owner's decisions (10 December): a link only for a skier with the
-- feedback consent ticked; when the waxer has not rated the job, the skier's
-- Glide and Grip become its rating (it moves to History and the suggestions
-- learn from it), and when the waxer has, theirs wins and the skier's answer
-- is kept beside it; the logo bucket is readable by anyone (the page is open
-- to people not signed in), everything else stays private.

-- The logo: PNG, JPG or WebP, 2 MB, never SVG (it can carry script).
alter table public.organizations
  add column if not exists logo_path text
  check (logo_path is null or split_part(logo_path, '/', 1) = user_id::text);
grant update (logo_path) on public.organizations to authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('org-logos', 'org-logos', true, 2097152, array['image/png', 'image/jpeg', 'image/webp'])
on conflict (id) do nothing;

-- Public means read by address; writing is the account's own folder only:
-- <user_id>/<organization id>/<file>.
create policy "upload own org logos" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'org-logos' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "update own org logos" on storage.objects
  for update to authenticated
  using (bucket_id = 'org-logos' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'org-logos' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "delete own org logos" on storage.objects
  for delete to authenticated
  using (bucket_id = 'org-logos' and (storage.foldername(name))[1] = (select auth.uid())::text);
-- Listing the folder (the client's remove() and upsert need it) stays the owner's.
create policy "read own org logos" on storage.objects
  for select to authenticated
  using (bucket_id = 'org-logos' and (storage.foldername(name))[1] = (select auth.uid())::text);

create table public.feedback_requests (
  id uuid primary key default gen_random_uuid(),
  -- 144 random bits, URL-safe: the only thing guarding the page.
  token text not null unique
    default translate(encode(extensions.gen_random_bytes(18), 'base64'), '+/', '-_')
    check (length(token) >= 24),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  session_id uuid not null,
  skier_id uuid not null,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '14 days',
  used_at timestamptz,
  foreign key (session_id, user_id) references public.wax_sessions (id, user_id) on delete cascade,
  foreign key (skier_id, user_id) references public.skiers (id, user_id) on delete cascade
);
create index feedback_requests_session on public.feedback_requests (session_id);
create index feedback_requests_skier on public.feedback_requests (skier_id);

alter table public.feedback_requests enable row level security;
create policy "feedback_requests: read own" on public.feedback_requests
  for select to authenticated using (user_id = (select auth.uid()));
-- A link only for the job's own skier, and only with their consent ticked.
create policy "feedback_requests: add" on public.feedback_requests
  for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and exists (
      select 1 from public.wax_sessions w
      join public.skiers k on k.id = w.skier_id
      where w.id = feedback_requests.session_id and w.user_id = (select auth.uid())
        and k.id = feedback_requests.skier_id and k.feedback_consent
    )
  );
-- Only to close a link early (a new link replaces the old one).
create policy "feedback_requests: close own" on public.feedback_requests
  for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "feedback_requests: delete own" on public.feedback_requests
  for delete to authenticated using (user_id = (select auth.uid()));

grant select, insert, delete on public.feedback_requests to authenticated;
grant update (expires_at) on public.feedback_requests to authenticated;
grant all on public.feedback_requests to service_role;
revoke all on public.feedback_requests from anon;

create table public.feedback_responses (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null unique references public.feedback_requests (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  session_id uuid not null,
  skier_id uuid not null,
  glide smallint not null check (glide between 1 and 5),
  grip smallint check (grip between 1 and 5),
  comment text check (length(comment) <= 500),
  created_at timestamptz not null default now(),
  foreign key (session_id, user_id) references public.wax_sessions (id, user_id) on delete cascade,
  foreign key (skier_id, user_id) references public.skiers (id, user_id) on delete cascade
);
create index feedback_responses_session on public.feedback_responses (session_id);

alter table public.feedback_responses enable row level security;
create policy "feedback_responses: read own" on public.feedback_responses
  for select to authenticated using (user_id = (select auth.uid()));
create policy "feedback_responses: delete own" on public.feedback_responses
  for delete to authenticated using (user_id = (select auth.uid()));

-- No insert or update for anyone signed in: answers arrive only through submit_feedback().
grant select, delete on public.feedback_responses to authenticated;
grant all on public.feedback_responses to service_role;
revoke all on public.feedback_responses from anon;

-- Whether a job's grip zone had grip wax on it (skin care on a skin ski is not).
create function public.feedback_has_grip(p_session uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.wax_sessions w
    join public.wax_session_layers l on l.session_id = w.id
    where w.id = p_session and w.technique = 'classic'
      and l.zone = 'grip' and l.layer_role is distinct from 'skin_care'
  );
$$;
revoke all on function public.feedback_has_grip(uuid) from public, anon, authenticated;

-- What the public page shows, and nothing else: the skier's first name, the
-- day, where, the event, the organization's name and logo, and whether to ask
-- about grip. A token that does not exist says only "missing".
create function public.feedback_view(p_token text)
returns table (
  status text, first_name text, occurred_at timestamptz, venue text, event text,
  org_name text, logo_path text, has_grip boolean, consent boolean
)
language plpgsql stable security definer set search_path = '' as $$
declare
  r public.feedback_requests;
begin
  select * into r from public.feedback_requests where token = p_token;
  if not found then
    return query select 'missing'::text, null::text, null::timestamptz, null::text, null::text,
      null::text, null::text, false, false;
    return;
  end if;
  return query
  select
    case when r.used_at is not null then 'used' when r.expires_at <= now() then 'expired' else 'open' end,
    coalesce(nullif(trim(k.first_name), ''), split_part(k.name, ' ', 1)),
    w.occurred_at,
    coalesce(v.name, w.venue_label),
    coalesce(nullif(trim(w.event_name), ''), t.name),
    o.name,
    o.logo_path,
    public.feedback_has_grip(w.id),
    k.feedback_consent
  from public.wax_sessions w
  join public.skiers k on k.id = r.skier_id
  left join public.venues v on v.id = w.venue_id
  left join public.trips t on t.id = w.trip_id
  -- The trip's organization, else the skier's (the first by name, not archived).
  left join lateral (
    select o.name, o.logo_path from public.organizations o
    where o.user_id = r.user_id and o.archived_at is null
      and (o.id = t.organization_id
           or (t.organization_id is null
               and o.id in (select so.organization_id from public.skier_organizations so where so.skier_id = k.id)))
    order by (o.id = t.organization_id) desc nulls last, o.name
    limit 1
  ) o on true
  where w.id = r.session_id;
end;
$$;

-- The answer. Refused unless the link is open; then the link is used. When
-- the waxer has not rated the job, the answer becomes its rating.
create function public.submit_feedback(p_token text, p_glide smallint, p_grip smallint, p_comment text)
returns text
language plpgsql volatile security definer set search_path = '' as $$
declare
  r public.feedback_requests;
  grip_asked boolean;
  note text := nullif(left(trim(coalesce(p_comment, '')), 500), '');
begin
  select * into r from public.feedback_requests where token = p_token for update;
  if not found then return 'missing'; end if;
  if r.used_at is not null then return 'used'; end if;
  if r.expires_at <= now() then return 'expired'; end if;
  if p_glide is null or p_glide not between 1 and 5 then return 'invalid'; end if;
  grip_asked := public.feedback_has_grip(r.session_id);
  if p_grip is not null and (not grip_asked or p_grip not between 1 and 5) then return 'invalid'; end if;

  insert into public.feedback_responses (request_id, user_id, session_id, skier_id, glide, grip, comment)
  values (r.id, r.user_id, r.session_id, r.skier_id, p_glide, case when grip_asked then p_grip end, note);
  update public.feedback_requests set used_at = now() where id = r.id;

  update public.wax_sessions w
  set glide_rating = p_glide,
      grip_rating = case when grip_asked then p_grip end,
      status = 'completed',
      done_at = coalesce(w.done_at, now())
  where w.id = r.session_id
    and w.glide_rating is null and w.grip_rating is null
    and w.durability_rating is null and w.kick_feel is null
    and not coalesce(w.awaiting_ski, false);
  return 'saved';
end;
$$;

-- The opt-out link at the foot of the page: the skier's consent goes off (the
-- stamp trigger clears its date) and no new link can be made for them. Works
-- on any link that exists, used or expired, as the skier may come back later.
create function public.feedback_opt_out(p_token text) returns text
language plpgsql volatile security definer set search_path = '' as $$
declare
  r public.feedback_requests;
begin
  select * into r from public.feedback_requests where token = p_token;
  if not found then return 'missing'; end if;
  update public.skiers set feedback_consent = false where id = r.skier_id and user_id = r.user_id;
  return 'stopped';
end;
$$;

revoke all on function public.feedback_view(text) from public;
revoke all on function public.submit_feedback(text, smallint, smallint, text) from public;
revoke all on function public.feedback_opt_out(text) from public;
grant execute on function public.feedback_view(text) to anon, authenticated;
grant execute on function public.submit_feedback(text, smallint, smallint, text) to anon, authenticated;
grant execute on function public.feedback_opt_out(text) to anon, authenticated;
