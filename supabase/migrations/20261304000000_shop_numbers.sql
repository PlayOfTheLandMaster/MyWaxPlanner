-- The shop's own numbers (ski labels, step 3; the owner's request, 29 December
-- 2026): a Customer ID on a skier's place in an organization, so it is typed
-- once, and a Transaction number on a wax job. Plain text, as their formats
-- are unknown, and not unique: a family may share one.
-- Both sit under their tables' own rules, so only the account that waxed reads
-- them. label_view() and feedback_view() name their columns and leave these
-- out, so no public page is sent them; rls_check.sql holds label_view to it.
alter table public.skier_organizations
  add column customer_id text check (length(trim(customer_id)) between 1 and 60 and length(customer_id) <= 60);
alter table public.wax_sessions
  add column transaction_no text check (length(trim(transaction_no)) between 1 and 60 and length(transaction_no) <= 60);
