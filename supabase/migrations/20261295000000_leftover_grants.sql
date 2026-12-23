-- Take back the last of hosted Supabase's default grants for signed-in users:
-- TRUNCATE, REFERENCES and TRIGGER, on 14 older tables and wax_session_list
-- (found in the 22 December 2026 security review; approved by the owner).
-- Row Level Security does not stop a TRUNCATE. Nothing reachable through the
-- API could run one, so nothing was exposed. The app uses none of the three.
-- No row is touched, and select, insert, update and delete stay as they are.
revoke truncate, references, trigger on all tables in schema public from anon, authenticated;
