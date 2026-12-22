-- Feedback about the app itself, sent from the foot of a page (the owner's
-- request, 22 December 2026). Not feedback_requests / feedback_responses,
-- which are a skier's answers about their skis.
--
-- Anyone signed in may send; only an admin reads or deletes. The sender and
-- their email are filled in by the database, never sent by the app (no insert
-- grant on those columns), so nobody can send in someone else's name.
create table public.app_feedback (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  email text default (auth.jwt() ->> 'email'),
  -- The page's key and its question's topic, from lib/app-feedback/pages.ts. Never an address: those hold ids.
  page text not null check (page ~ '^[a-z-]{1,40}$'),
  kind text not null check (kind in ('problem', 'confusing', 'idea', 'praise')),
  about text check (length(about) <= 60),
  message text not null check (length(btrim(message)) between 1 and 2000),
  created_at timestamptz not null default now()
);
create index app_feedback_created on public.app_feedback (created_at desc);
create index app_feedback_user on public.app_feedback (user_id);

alter table public.app_feedback enable row level security;
create policy "app_feedback: send own" on public.app_feedback
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy "app_feedback: admins read" on public.app_feedback
  for select to authenticated
  using (exists (select 1 from public.app_admins a where a.user_id = (select auth.uid())));
create policy "app_feedback: admins delete" on public.app_feedback
  for delete to authenticated
  using (exists (select 1 from public.app_admins a where a.user_id = (select auth.uid())));

revoke all on public.app_feedback from anon, authenticated;
grant select, delete on public.app_feedback to authenticated;
grant insert (page, kind, about, message) on public.app_feedback to authenticated;
grant all on public.app_feedback to service_role;

-- Whether a person sees the link. Null: no choice of their own, so they follow
-- the app's default (FEEDBACK_LINK_DEFAULT in lib/app-feedback/link.ts), on for
-- now. Changing that default later then changes it for everyone who never chose.
alter table public.profiles add column feedback_link boolean;
