---
name: account-admin
description: "The Account and Your Preferences screens, forgotten passwords and password rules, the About this app PDFs and security summary, the Admin page, its counts, and the feedback link. Load when touching /account, /account/admin, login, lib/auth/, lib/admin/, lib/app-feedback/, or when the security summary is to be rewritten."
---

# Account, passwords and Admin

- **Account ends with About this app**: the tech stack and security summary
  PDFs (`public/docs/`, behind sign-in through `proxy.ts`), the owner's
  request. Their sources are `docs-src/*.html`, printed with the preinstalled
  Chromium (`page.pdf`). A new edition gets a new filename (`public/` is not
  fingerprinted) and the links on Account change with it. Rewrite the
  security summary after a later audit; it states what was true on its date.
  The 10 December edition (`security-summary-2026-12-10.pdf`, after Part 3)
  re-checked the schema with organizations, trips, staff and feedback links:
  31 tables, all with RLS, no table granted to anon, the logo bucket the
  one public one, and the three feedback functions the only ones anon may
  call. Its second edition (`security-summary-2026-12-10b.pdf`, the same
  day) adds the password rules and re-checked the same. The 8 December
  edition did the same after wax boxes and the settings. The 22 December
  edition (`security-summary-2026-12-22.pdf`) covers the tighter grants,
  `app_feedback` (a 32nd table) and `admin_usage()`, says what the admin can
  see, and that whoever manages the hosting could reach the data. Its review
  found signed-in users still held TRUNCATE (which RLS does not stop),
  REFERENCES and TRIGGER on 14 older tables; `20261295000000` revoked them,
  and `rls_check.sql` fails if any table keeps one. Each is printed by Chromium's
  `page.pdf({ preferCSSPageSize: true, printBackground: true })`, and a
  table that crosses a page keeps its heading row in `<thead>`.
- **Passwords: 10 characters and no leaked ones, set live by the owner**
  (10 December 2026, **Supabase:** Authentication → Sign In / Providers →
  Email; no tool here reads it, so it rests on the owner's word).
  `supabase/config.toml` says 6, but that is the local template. The app says
  the same 10 before Supabase does (`MIN_PASSWORD` in
  `lib/auth/new-password.ts`, at sign-up and Set a new password), and
  `passwordRefusal` turns Supabase's leaked-password refusal into plain words.
  Change the two together. Existing shorter passwords still sign in: Supabase
  checks the rules only when a password is set.
- **Account and Your Preferences follow the owner's chosen drawing** (10
  December 2026, the "Account redesign" canvas): Account opens with a card
  of you (photo, name, email, Edit your details), then How you wax as two
  filled choices, Skiers as one panel of rows (+ Add a skier last; each row
  keeps a Skis link), Settings (with Admin last, for the admin), About this app
  as rows (How to use moved there) and Sign out. **Your Preferences is its
  own screen**, `/account/preferences`, grouped You / Skiing / Suggestions
  with the three settings as switches over real checkboxes and a sticky
  Save. Links that pointed at `/account#prefs` go there now.
- **Admin is one page of links** (`/account/admin`, the owner's request, 22
  December 2026), opened from Account. Invitations and Wax details moved
  there from Account, so each has one place. A new admin-only thing gets a row
  there, except Picture for everyone, which stays on each wax's page only:
  its row could only open the wax box, and the owner took it off. The page's own check is a courtesy; the database's rules refuse.
- **Admin's counts come through one door, `admin_usage()`**
  (`20261294000000`, the owner's request), a security definer function that
  checks the admin itself. No admin read policy was added to anyone's tables:
  it returns counts, the account holder's name and email, and when they
  joined and last used the app, never what is in an account. Keep it so. The
  advisor flags it as callable by signed-in users: intended, it refuses
  them (`rls_check.sql`). A later day on the same wax is not counted as a wax
  job, and an archived organization is not counted.
- **A reset link lands on `/auth/confirm`, like the sign-up link**, so no new
  Redirect URL is needed in Supabase. The route sends a reset to the fixed
  `/account/password` (never a path named by the link): `type=recovery` when
  the email template sends a token hash, else the session's `amr`
  (`isRecoverySession`). Supabase's default link is a PKCE code, which only
  works in the browser that asked for it; hence "open it on this device, in
  this browser". Switching the Reset Password template to
  `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=recovery`
  would lift that; it is the owner's to change in Supabase (ask first).
  The request says the same thing whether or not an account exists.
- **Every password box is `PasswordInput`** (`components/password-input.tsx`,
  the owner's request): a Show/Hide button inside the box's right end,
  `type="button"` so a tap never submits. A new password field uses it too.
