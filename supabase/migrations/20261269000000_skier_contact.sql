-- Skiers' names in two parts, contact details, feedback consent and their
-- usual technique: Quick entry's Skiers grid (the owner's request of 10
-- December 2026, Part 2) and, in Part 3, feedback by link.
--
-- `name` stays the display name every screen shows ("Anna S."), unique per
-- account as before. first_name and last_name hold what was typed; rows from
-- before are filled from `name` (the last name is then only its initial).
-- Nothing existing is renamed or removed.

alter table public.skiers
  add column first_name text check (length(first_name) <= 40),
  add column last_name text check (length(last_name) <= 60),
  add column contact_email text check (length(contact_email) <= 254),
  add column contact_phone text check (length(contact_phone) <= 40),
  add column feedback_consent boolean not null default false,
  add column feedback_consent_at timestamptz,
  add column usual_technique text check (usual_technique in ('classic', 'skate'));

update public.skiers
set first_name = coalesce(substring(name from '^(.*\S)\s+\S\.?$'), name),
    last_name = substring(name from '^.*\S\s+(\S)\.?$')
where first_name is null;

-- The date consent was given is set by the database, never by a form: it
-- is the record of when the box was ticked, and is cleared when it is
-- unticked (Part 3's opt-out link unticks it too).
create function public.stamp_feedback_consent() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.feedback_consent and (tg_op = 'INSERT' or not old.feedback_consent) then
    new.feedback_consent_at := now();
  elsif not new.feedback_consent then
    new.feedback_consent_at := null;
  else
    new.feedback_consent_at := old.feedback_consent_at;
  end if;
  return new;
end;
$$;

create trigger stamp_feedback_consent before insert or update of feedback_consent, feedback_consent_at on public.skiers
  for each row execute function public.stamp_feedback_consent();
