---
name: app-look
description: "Why the screens look as they do: the redesign the owner chose, Barlow, the tin colours, panels, photos of skiers and waxes, the background photos, and the app icon and installing. Load when changing colours, fonts, photos, the icon, or designing a new screen, and before using the frontend-design skill."
---

# The look: redesign, photos and the app icon

## The frontend-design skill

`.claude/skills/frontend-design/` is Anthropic's skill, copied unchanged from
`anthropics/claude-plugins-official` (commit 669039194fe2; the `claude-code`
repository no longer holds it) at the owner's request. **The owner's rules in
CLAUDE.md and here win over it.** It calls some of this app's deliberate choices
generic: the "← Today" back links, lines joined with " · " (a session card's
technique · pair line), the same rounded card throughout. Those stay. Use it for
a new screen's look, not to restyle existing ones unasked. To update it, copy
the new version over both files and note the commit here.

**The redesign the owner chose with it** (December 2026, three steps; step 3,
fewer boxes, done on Today, Sessions, History, Wax box and Learn):

- **One bold element: Today's temperature**, large, over the wax-tin band
  (`WeatherFold`, `lib/weather/tin.ts`). The `--tin-*` colours are for
  temperatures and wax types only, never decoration. The band's bounds are a
  spread across makers, not one maker's; the suggestions never read it.
  **Its order is the owner's: green, blue, violet, yellow, red**, coldest to
  warmest (a wax for most of the winter, 15 degrees or more from −5 °C or colder to 0 °C or warmer, is `all`: white, near black in the light look, on every stripe and edge) (`TINS`; yellow 0 to +3 °C, red +3 and warmer). It shipped with red
  before yellow and the owner corrected it on 7 December. The how-to guide
  names the order, in the app and the shareable copy; change all three
  together.
- **It stays on a solid card.** The mock-up drew it open on the page, but no
  text may sit on the background photo, so the card stayed.
- **Headings and big numbers are Barlow** (`layout.tsx`,
  `next/font/local`, two committed Latin files in `app/fonts`); body text is
  the system font. A base rule in `globals.css` gives every `h1` and `h2` the
  face, and an `h2` with no size of its own is `text-lg`, as the face
  reads a size smaller. Use `font-display` for a number meant to stand out.
  Only its two bold weights (600, 700) are committed, so `font-normal` inside a
  heading still draws bold: add `font-sans` too (Today's wax's location).
  Never `next/font/google`: it downloads while the build runs. The files are
  served from `/_next/static`, which `proxy.ts` skips, so the sign-in page gets
  the face too; a font put in `public/` would be sent to /login instead
  (the matcher skips images, not fonts).
- **A button that waits is tile with dark text** (Today's Start a new wax
  session and Record a wax job before the conditions are in), not a faded
  blue that cannot be read. It was muted grey text until 7 December, which
  the owner found too faint; the reason line under it is dark too. The grey
  tile alone says it is not ready. It has the accent outline of the buttons
  below it (the owner's request, 7 December): a plain grey block did not read
  as a button. Other faded buttons elsewhere are untouched.
- **A list is one panel, a row each, not a stack of cards** (`panel` in
  `components/fold.ts`: a border, a larger corner and a line between rows).
  A new list uses it too. Rows inside carry no border or corner of their own;
  a row that needs to stand out is tinted instead (the Sessions tab keeps its
  blue and green as a tint and a 4 px left edge; a wax just added is
  `bg-active`, where its card was outlined). On Today, the weather row sits
  under Location, so `WeatherFold` takes `venue={false}` there and does not
  repeat the name; the planner keeps it. Account, Tools, the Glossary and
  Running low already listed rows inside one card and were left alone;
  joining Account's Venues and Sign out rows would have moved Invitations.
- **Barlow at full width, not Semi Condensed.** The narrow cut shipped first
  and the owner found the headings squished; they picked full-width Barlow
  from a sheet of five (Overpass, Atkinson Hyperlegible, Bitter and the
  system font were the others). Show the owner a picture of options before
  changing a face again.

## Photos

- **A skier is a round photo with the name under it, not a name bubble**
  (the owner's request), everywhere a skier is named or picked:
  `SkierAvatar`. With no photo, a person's outline; "Everyone" is a group
  outline. Sizes are the owner's: 70 px (`md`: the picker, the Skis page, the
  photo cards) and 50 px (`sm`: the banner, Today, the Account list), 25 %
  bigger than first built; the name's width grows with them. On a 390 px
  phone the picker fits two to a row, which is fine. A new place that names or picks a skier uses it too.
  **The picked one is a tile filled with the accent, with a tick on the photo**
  (`selected` on a `skierTile`; the owner's request of 22 December 2026: a
  faint tile and a thin ring could barely be told). A skier only named, with
  nothing to pick, takes `named` instead: `selected` there drew a tick and an
  unseen ring on Today for a few hours.
  `loadSkierContext` signs every skier's photo and the account holder's
  (`mePhoto`) once per request, so a screen never signs its own. The photos
  are private to the account (`skier-photos`, owner-folder policies like
  wax-photos): a coach's athletes are children as often as not.

- **A photo preview is capped by the screen, not by a fixed height.** Wax
  photos are tall portrait shots of bottles, and a `max-h-48` (192 px) or
  `max-h-72` cap shrank a bottle to a sliver in a wide iPad card. The
  previews (Add a wax, a wax's Photo card, Picture for everyone) use
  `max-h-[70vh] w-full object-contain`: the full width, the whole photo.
  List thumbnails stay small squares on purpose.

- **A thumbnail falls back to the full photo** (`ThumbImg`,
  `lib/storage/thumb-fallback.ts`). Thumbnails are Supabase's image
  resizing (`signedPhotoUrls` with `thumb`), which answers a burst with "Too
  many requests" (429 in the storage log, 400 to the browser): on 7 December
  the owner's wax box of 20 photos showed about half blank. Each thumbnail's
  link carries its original's in the fragment (`#full=…`, never sent to the
  server), and `ThumbImg` swaps to it on error, also checking an image that
  failed before the page's JavaScript ran. Show a signed thumbnail through
  `ThumbImg` (the wax box, Add a wax's results, `SkierAvatar`), never a bare
  `<img>`. To find why a photo is blank, read the `storage_logs` attributes
  (`error.raw`), not only the edge log's status.

- **The background photos' strength is the owner's call** (`.background-photo`
  opacity in `globals.css`, light and dark set separately). They asked for
  10% stronger, twice, and got exactly that each time (0.11 → 0.121 →
  0.133, 0.16 → 0.176 → 0.194), not ten points more: change it by the owner's figure and say which reading was
  used. Cards stay solid, so no text ever sits on a photo; keep it that way
  at any strength. `public/` is not fingerprinted, so a replaced photo needs
  a new filename or phones keep the old one.

## The app icon and installing

- **The icon is the owner's choice: a waxing iron on a ski, a snowflake cut
  into its plate** (10 December 2026, option D of six irons, after a sheet of
  six snowflakes and a sheet of six "make it ours" ideas). It replaced a wax
  drop holding a snowflake with an orange dot, which people read as a drop of
  blood: keep red and orange out of it. It is drawn at 90% so the ski's ends
  stay inside the maskable safe zone (a circle of 40% of the size); a new
  drawing must too. Show the owner a sheet of options, at icon, home-screen
  and tab size, before changing it again. The design system's Logos tile names
  it; change it too.
- **One drawing, every size.** `src/app/icon.svg` is the icon; change it, then
  run `node scripts/make-icons.mjs`, which renders the others in the
  preinstalled Chromium (no image library). iPhone/iPad and Android's
  maskable icon are full-bleed squares, because the phone cuts its own shape;
  a rounded one would show blue corners inside the phone's rounding.
- **`public/icons/` is not fingerprinted**: a redrawn icon keeps its address, and
  a phone that installed the app may keep the old picture. Next adds a hash
  to `apple-icon.png`, `icon.svg` and `favicon.ico` itself.
- **Installed, the app has no reload arrow and no address bar** (`display:
  standalone`). The update bar is the only way to a new version there, and
  every screen needs its own way back.
- The manifest and `/api/version` skip `proxy.ts`: a phone fetches the
  manifest with no session, and neither needs one.
