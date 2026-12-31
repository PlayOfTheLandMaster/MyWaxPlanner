---
name: plans-payments
description: "What each plan costs and holds, trial limits and read only (built, switched off), and Stripe (built, switched off, step 4 to come). Load when touching lib/plans/, lib/payments/, api/stripe, account_plans, plan_settings, payment_settings, enforce_plan, or when prices, trials or subscriptions come up."
---

# Plans, limits and payments

## Plans and fees (limits built but off; no payment yet)

The owner's plan for charging, once skiers, clubs and shops work (10
December 2026), recorded so the code is shaped for it. No payment is
built, and the trial's limits are built but switched off (below). The first step, begun 22 December 2026: each account's use is counted on the Admin page (`admin_usage()`).
Still to do when asked: record each account's and organization's plan, and
count an organization's skiers and staff.

- **The plans:** Individual (yearly, with a free trial), Family (yearly, up
  to six family members), Club (yearly, one tier up to 100 members, another
  over 100), Shop (yearly, no limit). Individual and Family belong to an
  account; Club and Shop belong to an organization (its `kind`), so a club
  shared between accounts later keeps its plan.
- **Staff are their own count, not members, and unlimited on every plan**
  (the owner's answer 1, and "Staff unlimited"). A staff person who also
  skis gets a skier record as well, which is counted as a skier.
- **A Club or Shop plan includes its holder's own Individual use** (answer 2).
- **A skier is counted once in every entity they are added to** (answer 3):
  in a family and a club, they count in both.
- **Trials are limits, not only days** (answer 4): an Individual trial is a
  number of skis and waxes; a Club or Shop trial is a number of skiers,
  skis and waxes. The numbers are the owner's to choose.
- Counting goes through one place (as `can_use_organization()` does for
  access), so a rule changes in one function.
- **Prices and limits, the owner's decisions of 29 December 2026** (all a
  year, in Canadian dollars):
  - Trial: free, 2 pairs of skis, 4 waxes (2 glide, 2 grip; other products do
    not count), 1 skier. A Club or Shop trial: 5 skiers, 5 pairs, 10 waxes.
  - Individual $19.95, Family $29.95, Club $69.95 (up to 100 skiers) or $89.95
    (over 100), Shop $99.95 (no limit on skiers).
  - With no plan, a person sees everything and cannot create new records.
  - A trial account stays active six months from the day it was created,
    unless they subscribe; then read only for one year, then deleted.
  - Read only still lets a session under way be rated, and History be
    downloaded.
  - **Built (step 1):** `account_plans` (`20261296000000`), a row only once
    needed (none means a trial), and a Free tick on Admin → Each
    account. An admin may write only `free`; `plan` waits for the payment
    service. Next: trial limits and read only, then Stripe, then the scan.
  - **Built (step 2), switched off:** trial limits and read only
    (`20261297000000`). **On:** `update public.plan_settings set limits_from =
    now();`, only on the owner's word; null switches off. The database
    refuses (`enforce_plan`, code `WX001`, before insert only: nothing held is
    ever taken away, and editing, rating, conditions and photos still work);
    the screens only explain (`PlanNote`, `ReadOnlyBar`, `/account/plan`),
    with numbers from `my_plan()`, never repeated in the app. A button with no
    place for a reason calls `redirectIfRefused`. A new table people add to
    needs the `zz_enforce_plan` trigger. A new wax type is listed in
    `enforce_plan` too (a test compares). Having an organization in use is
    what makes a trial a club's or shop's; one skier means one besides you.
    The advisor flags `my_plan()` as callable by signed-in users: intended,
    it answers about the caller only.
  - **Admin → Each account is a `DataChart`** (the owner's request: a list
    would grow unwieldy), its filters worked on the page. A row just ticked
    stays put and in view until a filter or the sort changes (`settled`), so
    ticking down the list never puts another account under the finger.
  - **The owner took the suggestions for the rest** (29 December): a lapsed
    paid plan is read only for three years, then deleted; an email goes 30
    days and again 7 days before any deletion; everyone's six months start on
    the day the limits go live, not the day they joined. The deletion itself
    still needs the owner's separate yes before it is switched on.
  - Scanning a group of waxes is for paid plans, never the trial (4 waxes
    leave nothing to scan). How many scans waits until one has been tried on
    real waxes. Until then Add a wax shows it greyed, marked Paid feature.

## Payments (Stripe, built in steps, switched off)

The owner's approval of 29 December 2026: Stripe, built to attach and detach,
and **everything the owner controls about it is in Admin → Payments**. A
customer's own buttons (buy, manage) will be on Your plan, only while the
switch lets them see it. Yearly plans renew by themselves with an email first;
a full refund within 14 days; Canada only for now; no tax (the owner expects
less than $30,000 in 2027).

- **The switch** (`payment_settings.mode`, `20261300000000`): off, admin (only
  the owner), on. It hides what is sold and nothing else: people who have paid
  keep their plan, and Stripe's messages are still recorded. On needs Stripe's
  live key; with the test key a made-up card would buy a plan.
- **It touches the app in two places**: `account_plans.plan`, which
  `record_subscription()` sets, and the buttons on Your plan. To remove it,
  delete `src/lib/payments`, `src/components/payments`, `src/app/api/stripe` and
  `account/admin/payments`, its row on Admin, `PaidPlans` and `loadMyPayments`
  on Your plan and Account, the path in `isPublicPath` and the `stripe` package. Trial limits are another switch and need none of it.
- **The webhook asks Stripe, and believes only the signature.** It takes the
  subscription's id from a signed message and reads it back, so a repeat or a
  late message is harmless. It is the one use of `createServiceClient()`.
- **A plan is read from the price's metadata (`plan`), never its lookup key**,
  which moves to the new price when a price changes.
- A purchase with a test card is kept (`live` false) and never counts. The
  preview and the live site share a database, so this matters.
- Secrets are the owner's to paste into Vercel, never the chat:
  `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `SUPABASE_SECRET_KEY`.
- **The plans in Stripe are made by a button** on Admin → Payments
  (`setUpCatalogue`), never by hand: five products, a yearly price each and the
  settings of Stripe's Manage page. Prices live in `plans.ts`; after changing
  one, press the button again. A price in Stripe that differs from the screen
  is never sold (`isRightPrice`), and those already paying keep the old one.
  The switch will not leave Off until all five are there.
- **Buying leaves the app by `location.assign`**, not a form: the security
  headers refuse a form posted to another site. Coming back goes through
  `/api/stripe/return`, which asks Stripe at once; if that fails the page says
  not to pay again and the webhook finishes it.
- **Manage my plan is Stripe's own page.** A larger plan starts at once for the
  difference, a smaller one when the year is up; cancelling keeps the year.
  It works with the switch off. A refund is made in Stripe, from the row under
  Purchases on Admin → Payments, and does not end the plan by itself.
- **Canada only is asked for, not enforced**: the page says so and Stripe takes
  a billing address, but a card from elsewhere would still go through.
- **Step 4 must also turn on** Stripe's email before a renewal and its receipts
  (the owner's, in Stripe; no code can check them). Until then no screen
  promises that email.
- Tested so far only against a stand-in for Stripe.
- **What a paid plan holds** (step 3, `20261301000000`, in `plan_state()`):
  skiers besides you, Individual 1 (the owner's yes, 29 December 2026:
  one extra skier within the one account, never a second sign-in), Family 5, the smaller Club 100, the
  larger Club and Shop no limit. Skis and waxes have none, staff never count. **The
  trial's switch (`limits_from`) starts these too**: until then nobody is held
  to anything, or someone paying would get less than someone who is not. A
  move to a smaller plan takes nothing away.
- **A plan that lapses is read only at once**, because the six months are long
  past; one refunded in its first days goes back to what was left of the trial.
  `account_plans.lapsed_plan` and `lapsed_at` name it (three years, then
  deletion, count from there). Set by `record_subscription()`, so nothing else
  reads the payment tables.
- **The last organization of a Club or Shop plan that renews cannot be deleted**
  (`plan_needs_organization()`, in the delete policy): cancel the plan first.
  The advisor flags it as callable by signed-in users: intended, it answers
  about the caller only.
- **Still to build:** 4, the rehearsal with test cards.
