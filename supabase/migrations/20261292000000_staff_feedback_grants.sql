-- The staff list and the feedback links, held to what the app uses, as
-- 20261291000000 did for organizations: hosted Supabase's grants on a new
-- table had made the column grants in 20261271000000 and 20261272000000
-- mean nothing. An account could change more of its own rows than intended
-- (say a used feedback link was unused); never anyone else's. Approved by
-- the owner on 22 December 2026.
revoke all on public.organization_staff from authenticated;
grant select, insert, delete on public.organization_staff to authenticated;
grant update (name, role, email, phone) on public.organization_staff to authenticated;

revoke all on public.feedback_requests from authenticated;
grant select, insert, delete on public.feedback_requests to authenticated;
-- Only to close a link early.
grant update (expires_at) on public.feedback_requests to authenticated;
