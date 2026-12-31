---
name: ski-labels
description: "The QR code label on a pair of skis: one label for each pair, what its public page may and may not show, privacy, printing at 54 x 25.4 mm, the shop's numbers and their Excel download, label scanning, and the Ski ID. Load when touching lib/labels/, components/labels/, src/app/s/, ski_labels, label_view, or skis.code."
---

# Ski labels and stickers

## Ski stickers and labels (labels are built; a sticker nobody waxes for is not)

The owner's idea (10 December 2026): a shop, club or individual sticks a
QR code on a pair of skis to identify it, with the club's or shop's logo
and the MyWaxPlanner.com address on the sticker. The labels for shops, further
down, came from it; a sticker for its own sake is not built. The
owner's answers:

- **No skier's name**, ever: not on the sticker, and not on what a
  stranger sees when scanning one (skiers are often children).
- **One at a time on a label printer**, on weatherproof poly labels for
  Dymo-type printers, 1 × 2⅛ in (about 25 × 54 mm; the owner's example is
  Uline S-24732). The sticker may be at most 3.55 cm wide on the ski, so
  the 25 mm side goes across it. A thermal label printer prints black
  only: the logo prints in black and white. (The owner first said vinyl
  from a print shop; the labeller replaced that.)
- **The first scan identifies the pair.** Each sticker carries its own
  short random code; scanning it on the Add a pair of skis card ties it to
  that pair. After that, scanning is optional, at the start of a wax job,
  to pick the pair.
- **A stranger's scan shows the club's or shop's name and logo**, nothing
  else (an individual's sticker shows only My Wax Planner).
- **A sold or deleted pair's sticker is switched off**, never handed on.

**Ski labels for shops, as a paid extra** (the owner's idea, 29 December 2026;
all three steps built, below): set-up for printing labels with the shop's
logo, the skier's **initials** (the owner's answer, never the name), a QR code
and the Ski ID (the date, until 31 December), at $299 once plus $39.89 **a year** for maintenance, on top of the
yearly plan.
The QR code holds a **short link** (the owner's yes, 29 December 2026) to a page
with the shop's name, logo and web address, the day's conditions and the waxes
applied, for anyone who scans it, and never the skier. All of it as text in the
code would print too fine for a 25 mm label. This widens "only the shop's name
and logo", above, for these labels alone.
**One label for each pair of skis, printed once** (the owner's idea and yes, 31 December 2026;
`20261314000000`; it was one for each wax job). `ski_labels` holds a `ski_id` or a `session_id`, never
both: a pair's shows its latest finished waxing (`label_session()`), and those printed before, for one wax job, keep
showing that job. Finish makes the pair's label the first time; after that there is nothing to print (`?saved=labelled`). It
prints the Ski ID where the date was, as a day would soon be wrong. A pair that changes hands loses its label, by
trigger. Private is for the pair. Once waxed again, the wax job before can no longer be rated, and a rating page left
open is refused (`waxed_at` sent with the form). Read a job's label through `findLabel` (`lib/labels/find.ts`).
**The page names the tech as "Fred S."** (the owner's request, same day), cut short in `label_view()`, for shops only.
A made-up sample is at `/s/sample` (public, reads nothing; its first home, a
private Claude page, showed nothing on the owner's phone). At 54 × 25.4 mm its
link reads back even at a label printer's 203 dpi. Real pages are `/s/<code>`,
and end with a link to www.mywaxplanner.com (the owner's request). Its heading is
"Finishing glide for A.S.": the initials printed on the label (the owner's words,
29 December 2026), and nothing else about the skier.
The label itself prints MyWaxPlanner.com under the Ski ID, 7.5 pt (the owner's
request, same day).
**The conditions are the ones the wax was chosen for, never where or when the shop
waxed** (the owner's rule, 29 December 2026): a skier may have skis waxed today for
another place on another day. So the page reads the wax job's own saved
conditions (its venue, its day and that forecast), names both beside them, and
never looks the weather up again at a scan. A wax job for a day not chosen yet
(`awaiting_ski`) has none, and the page says so.
The date printed on an older label, for one wax job, is the day it was waxed (the owner's answer, same
day); the page shows both days.
**Room for the shop's own Customer ID and Transaction number** (the owner's idea,
same day; built, step 3 below): seen only by
the shop's account, signed in. **Never inside the QR code**, which any phone can
read in full: they sit in the database beside the wax job, and the public page is
never sent them. Both optional plain text (their formats are unknown). The
customer ID belongs to the skier in that organization, so it is typed once; the
transaction number belongs to the wax job. Ways to meet a shop's system, simplest
first: type or scan the number in; search by either; both as columns in a
spreadsheet (**Download wax jobs** on the organization's page: every wax job for
the days chosen, rated or not, with the skier's **full name**, the owner's yes;
the label and its page keep to initials); a web address the shop sets, with a place for the number, as an Open
in our system button; a direct connection only once a real shop names its system.
**The first three are agreed for the labels' first version** (the owner's yes, same
day); the button and the direct connection wait.
A shop can mark the wax **private** (the owner's rule, same day): a casual scan
then reads "Wax: Private", with the conditions and the shop still shown, and the
shop, signed in, sees the waxes. The page must never be sent them: private is
decided on the server, not hidden on the screen. Taken as one choice for the
whole wax job (the pair, since 31 December), changeable after printing, since the page is read at each scan.
Every layer is listed, as the link's size does not depend on them, the finishing
glide first. Most shops apply no grip wax (the owner's word), so Grip shows only
when there is one, never as missing. If waxes are ever printed on the label
itself, where room is short: the finishing glide, and the grip if any.
**Step 1 is built** (`20261302000000`, `ski_labels`, `lib/labels`,
`components/labels`): a wax job's page has Make a ski label once waxed (never on
a later day, which is the same waxing), and the page is `/s/<code>`, drawn by the
same card as the sample.
- **A shop also ticked Ski labels on Admin → Each account** (`account_plans.labels`, `20261303000000`, the owner's yes;
  `mayUseLabels`). An admin and a club so ticked had them too, until the owner found Ski label and Shop numbers on a wax
  job of their own (31 December 2026): **a shop's parts show in a shop's account only**. The insert policy still allows an admin and any ticked account; the screens do not. This is how labels are turned on for a paying shop. Unticked,
  no new ones; those made keep working, and keep their card (print, change, delete).
- **The code is 11 characters and no longer**: with `https://www.mywaxplanner.com/s/`
  that is 42 bytes, the most a version 3 code holds; one more and every dot
  shrinks. The app cannot choose it, and it never changes.
- **Signed in as its maker, the page starts with ← Back to the wax job** and opens in the
  same window: the installed app has no back button, and the owner was stuck there.
  The wax job's own back link never returns to it, and `/history/<id>` and `/session/<id>` are one page on the trail (`lib/nav/trail.ts`):
  counted as two, the two links pointed at each other.
- **A label's shop is chosen when it is made and never changed** (the owner's rule, 31 December 2026; `saveLabel` ignores one
  sent with a change). Its page shows the QR code to its maker only: anyone else has just scanned it.
- **`label_view()` is the page's only door**, and the advisor flags it as callable
  by anyone: intended. It leaves the waxes out of a private label unless its own
  account asks, so the page asks with the visitor's session.
- **Step 2, printing** (`/session/[id]/label`, `lib/labels/print.ts`): a PDF of
  exactly 54 × 25.4 mm, or `?paper=letter`, the same at true size on Letter to try
  without a label printer. It is drawn on the server with `pdf-lib`, in its built-in
  bold face (Barlow is here only as web files, which it cannot embed); the logo is
  turned grey and stretched to full black by `sharp`. The QR code is **one shape**,
  not a square a dot, which showed hairlines. On an iPad the PDF goes to the share
  sheet, never a tab: opened in the installed app it would have no way back.
  Not yet tried on a real label printer: which one, and whether its app takes a
  PDF, is still to learn (some take only pictures).
- **Step 3, the shop's numbers** (`20261304000000`, `lib/labels/shop-jobs.ts`):
  `skier_organizations.customer_id` and `wax_sessions.transaction_no`, on a wax job's
  Shop numbers card (from the waxing on, not only once waxed: the paperwork comes in
  with the skis) and in a customer's Edit. History has Find a past wax job, by
  either number, and the spreadsheet. All of it only for a shop (`mayUseNumbers`). `save_wax_session()` does not know `transaction_no`; it is saved
  on its own. Copies and later days do not carry it: a transaction is one wax job.
  `rls_check.sql` proves `label_view()` never sends either; keep a new public
  function to named columns. The Customer ID should be the shop's own number, never
  a phone number or an email. **The download is a real Excel file, not
  a CSV** (the owner's request, 29 December 2026): Excel drops a CSV's leading zeros
  (0042 opens as 42). `lib/xlsx/write.ts` writes it with no library: text cells stay
  text and days are real dates. History's download stays a CSV.
- **Label scanning** (the owner's idea and choice, 30 December 2026; `account_plans.scan`, `20261313000000`): a tick of
  its own on Admin → Each account, off by default, quiet and greyed where a shop would use it, until a real scanner
  has been tried. A scanner types the QR code's link and Enter into the Customer ID box (`readLabelLink`); the label
  leads to its pair (an older one, to its wax job and so the pair) and the customer, read from the shop's own rows. The tick only shows it; no
  policy depends on it. `readNumber` refuses a label's link as anyone's number, ticked or not.
- **Every pair has a Ski ID** (`skis.code`, `20261310000000`, `lib/skis/code.ts`, the owner's
  request, 30 December 2026), in every account: six letters and digits made by a trigger, shown as
  K7M-4QX, never changed or given out again (`ski_codes` keeps the used ones). It is **not in the QR
  code**, which is full: the label's code leads to the pair, and
  `label_view()` sends maker, model and Ski ID. Never send the pair's own name, which may hold a
  customer's. A shop's Customer ID box takes a Ski ID too, looked for after a Customer ID and never
  saved as one.
- The QR code is always the live www address in production, whatever address the
  app is open at. On a preview it points at the preview.

So a label's code is its own row, not a column on `skis`, and never the pair's id.
Still to check: how the owner's iPad reaches the label printer (a
wireless model, or the maker's own app taking a PDF; the app makes a PDF), and whether a
label lasts a season of skiing, scraping and hot wax, now that it stays on the ski.
