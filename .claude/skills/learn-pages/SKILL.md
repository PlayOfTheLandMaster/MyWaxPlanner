---
name: learn-pages
description: "Notes, videos, the glossary, and the two short how-to guides with their word limits. Load when touching /learn, lib/learn/, or when a screen changes that a how-to guide describes."
---

# The Learn tab and the how-to guides

- **Waxing notes are private; the video library is shared.** Both are on
  the Learn tab, but `learn_notes` is each skier's own (owner-only policies)
  while `learn_videos` is written by admins for everyone. Don't merge them.
  The one exception: an admin may publish their own note (`published`;
  only an admin may set it, by policy), and everyone reads it, read only.
  The writer alone still edits or deletes it.
  A note's text is shown as plain text (`whitespace-pre-wrap`), never as HTML
  or markdown. The third tab, Glossary, is neither: it is written in the code
  (`lib/learn/glossary.ts`), the same for everyone, with no table and nothing
  to edit on screen; terms are added there by a change, as they come up.
- **Video topics: change the label, never the key.** `TOPIC_LABELS` is what
  people read ("Grip" for `grip_hardwax`, "Base prep" for `cleaning`); the
  keys are in the database's check and every saved video. The list is the
  owner's eight (22 December 2026). The check still allows `grip_klister` and
  `race_prep`, no longer offered and used by no video; a test checks that
  every topic offered is one it allows.
- **A shop has its own how-to guide**, `src/lib/learn/shop-how-to.ts` (31 December 2026), on the same page: at most 400 words, the
  label parts only with Ski labels on. Change it when a shop's screen changes. It has no shared copy.
- **The how-to guide is `src/lib/learn/how-to.ts`**, and the shareable Claude
  Docs copy (artifact L54pdhQXd8XPcuqfVHq2Kh) is edited by hand to match.
  Update both when a screen changes. **It is short on purpose** (the owner's
  call, 28 December 2026: "No one will read it"): it had grown to over 5,000
  words, a sentence with each change, and is now about 1,000. Say how to do
  the main things; what a screen already explains stays off it. When
  something goes in, take something out: `how-to.test.ts` caps the whole at
  1,100 words, a part at 6 steps and a step at 35 words. The owner edited the
  words by hand on a printed copy (29 December 2026): keep their wording.
- **Learn → Glossary grows as words come up** (the owner's request, "start
  adding terms as they arise"). When a word confuses the owner, or a new
  screen, step or catalogue entry brings one in, add it to `WORDS` in
  `lib/learn/glossary.ts` in the same change. Every How? explanation is in
  the glossary already, filed under its word (`FILED_AS`), so a How? is never
  written twice. Plain words, no HTML; the test checks the order and that no
  How? is missing.
