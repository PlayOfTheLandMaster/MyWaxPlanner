---
name: catalogue-refresh
description: The yearly check of the shared wax catalogue against the makers' own pages — new waxes, temperature ranges, iron temperatures, snow types and the makers' application steps. Load when the owner asks for the annual refresh, asks for more waxes or makers, asks which waxes are missing a figure, or asks to check a maker's waxes.
---

# Refreshing the shared wax catalogue

The owner's plan: once a year, before the season (October is a good time),
check every shared wax against its maker's own pages. Makers change their
pages between seasons: Maplus added ranges to four lines after 6 December 2026,
and its blocks gained a printed snow type. This is how the December 2026 pass
was done, so the next one can repeat it.

## The rules that do not change

- **The maker's own print is the only source** (the `wax-box` skill, "Adding to the
  shared catalogue"): its site, its catalogue PDF, or a photo of its label.
  A shop's page may fill a gap only where that skill says so (skiwax.ca, ranges
  and snow types only, never over a maker's figure). A chatbot's answer is a
  to-do list, never a source. Never fill a figure from memory.
- **Fill gaps; never overwrite quietly.** Every update is guarded so it only
  touches an empty value (`cardinality(snow_types) = 0`, `iron_temp_c is
  null`, `temp_min_c is null`), and matched by the wax's `id`, never by name
  alone. Where a maker's page now *differs* from the catalogue, do not change
  it: list it for the owner, with both figures and the page, and ask.
- **New waxes need the owner's word.** A refresh fills in what is there; a
  wax the maker has added since is offered to the owner, not added. Show the
  owner a list per maker to pick from (an artifact page works well).
- **The owner's standing choices (11 December 2026):** leave out every
  fluoro wax (old stock, banned in racing) and every alpine-only wax. A wax
  whose fluoro content the maker does not state goes in as Don't know.
  Where a maker prints a separate Nordic range beside an alpine or general
  one, the Nordic range is the one to use (HWK's UHX line,
  `20261273000000`).
- **Collect the makers' application steps too** (the owner's request, 11
  December 2026: "do both"): general know-how goes into the How? notes and
  the Glossary with no maker names; a maker's own steps for one wax are
  stored with that wax. Where makers disagree on a figure (iron
  temperature, drying time), put both to the owner; never pick one quietly.
- **Quote, then decide.** Whoever reads a page copies the maker's words, in
  the page's language, with the address. Turning words into the app's values
  is a separate step, done against the rules below, and each decision is
  written into the migration's comment with the quote.

## Step 1: what is missing

Run in **Supabase** (MCP `execute_sql`), shared waxes only:

```sql
select b.name brand, p.id, p.name, p.category,
       cardinality(p.snow_types) = 0                              no_snow_types,
       coalesce(p.published_temp_min_c, p.temp_min_c) is null      no_range,
       p.iron_temp_c is null and p.category in
         ('hydrocarbon','synthetic','powder','fluorocarbon','base_prep') no_iron
from products p join brands b on b.id = p.brand_id
where p.created_by is null and p.active
order by 1, 3;
```

Leave out cleaners, removers, fiberlene, tape and base prep for snow types:
the question does not apply to them (their fluoro mark is "Does not apply"
for the same reason). Check `isIroned` in `lib/catalogue/ironed.ts` before
asking for an iron temperature: a liquid never has one.

## Step 2: read the makers' pages

**The makers the owner counts as the main ones** (11 December 2026):
Dominator, Fast Wax, Guru, Hertel, Holmenkol, HWK, Maplus, Optiwax, Red
Creek, Rex, Rode, Skigo, Star, Start, Swix, Toko, Vauhti and Vola. Masterwax
is in the catalogue too. Check each one's site is still on the
environment's allowed hosts before starting (`get_environment`); a new or
moved site needs `update_environment` with the exact host, which the owner
approves. Find a maker's own address with a web search first: guessed
domains were wrong twice (fastwax.com, hertelwax.com).

**`reader-brief.md`, next to this file, is the brief every reader got in
2026.** Copy it to the scratchpad, write beside it an `existing.txt` with the
catalogue's names per maker (the query in Step 1 without the `where` on
missing figures), and point each reader at both. It asks for
`new_waxes.json`, `instructions.md` and a report; readers may not be able to
write the report file and send it as their reply instead.

Spread the makers over a few read-only helpers (the Agent tool, run in the
background), one or two makers each. Give each one:

- the exact list of names to find;
- the maker's site from the table below, and nothing else;
- "quote the words, in the page's language, with the address; say *no snow
  type printed*, *page not found* or *site unreachable* rather than guess";
- a scratchpad folder to save the raw pages in, so a doubtful quote can be
  read again.

They must not edit the repository or the database.

### Where each maker prints what

| Maker | Source | How to read it | Notes from December 2026 |
|---|---|---|---|
| Swix | swixsport.com/us | `sitemap.xml` for product pages | Snow words are in the description. V and VP hard waxes print a new-snow and an old-snow range in their data ("Temperature Low/High Transformed Snow"). The liquids are one product per colour (HS7L, PS10L…), not one per line, so a catalogue row for a whole line ("HSL High Speed Liquid") matches no page. VR40 has no page. |
| Toko | www.toko.ch | No sitemap. The full wax list (`/wachs-tools/alle-skiwachse/`, grip waxes under `/alle-steigwachse-skincare/`), then `/product/show/<slug>/` | Read the German pages: the English ones start serving an anti-robot page after a few requests. An unknown slug quietly shows the list, not a 404. "Für alle Schneearten" = all snow types; "kalte und aggressive Schneeverhältnisse" and "mittlerer Schneetemperaturbereich" are temperature. High Performance Powder and Natural Speed have no page any more. |
| Vauhti | vauhti.fi | product sitemaps | The UP line shares one blurb, "in all snow types and weather conditions". Some products have a Swedish page and an English one that say different things; read both. |
| Maplus | www.maplus.it | `products.json?limit=250&page=N` (Shopify), then each product page | The page's "Dettagli tecnici" box: TEMPERATURA NEVE or ARIA, TIPO DI NEVE, Umidità, Applicazione (the iron temperature). Shop handles do not follow names (Xcelerate Pro 1 is `/products/xcelerate-pro-3`): match by title. When TIPO DI NEVE reads "TIPO DI SCIOLINA", it describes the wax, not the snow. |
| Skigo | shopen.skigo.se | `products.json?limit=250&page=N` (Shopify) | Swedish descriptions. "alla/samtliga snötyper" = all snow types; "alla fören"/"alla förhållanden" = all conditions. www.skigo.se holds no product pages. Some waxes appear only in a bulk pack (XC Glider). |
| Star | www.starskiwax.com | WordPress: `/wp-json/wp/v2/pages` | No product pages: each wax is a paragraph on its line's page, in English and Italian (`/it/`). Line-wide sentences ("especially on dry and cold snow") describe temperature, not type. |
| Rex | www.rexwax.cz (the importer) and rexwax-usa.com | Match by Rex's article number, which is the US SKU | rexwax.com is blocked here. The Czech site has ranges in product names and no snow types for the common waxes; several US products are not on it. |
| Masterwax | The maker's catalogue PDF, hosted on skiwax.ca's Shopify files: `cdn.shopify.com/s/files/1/2247/3993/files/2025_Masterwax_Catalog.pdf` | `pdftotext -layout`; render a page with `pdftoppm` when a table is unclear | Every Masterwax site is blocked here. The owner sent the link (11 December 2026); look for a 2026 file at the same place. Ranges sit beside a thermometer icon, no word for air or snow; only the Eco Powders say "Air temperature". Powders print iron "120/140°" (keep 120). Hot blocks print no iron temperature. The 2025 book added no wax the catalogue lacked. |
| HWK | www.skiwax.tirol/en (HWK's own shop), Nordic list `/en/product-category/nordic/` | **The owner saves pages from Chrome as PDF** (Share → Print → save) and attaches them | **HWK is not Holmenkol.** The shop answers every request from here with its own 403, whatever the allowed hosts say; do not disguise the request as a browser (the session's safety check refuses it, rightly). The list page prints a Nordic, Alpine or General range per wax: use Nordic. A screenful holds 9 of 206 products. |
| Rode | The maker's catalogue PDF: `cdn.shopify.com/s/files/1/2247/3993/files/RODE_catolog_2024-2025.pdf` | `pdftotext`, and render every product spread with `pdftoppm` | rode.it is unreadable here. The PDF is 20 two-page spreads (cite both page numbers). It has the RX22–RX62 iron temperatures (160/150/140/130/130) and R20–R50/R100G. Some sticks print a "Middle Europe" and a "North Europe" range: not the app's new/old snow pair; the Middle Europe one is the main range. Misprints: RXL Warm carries RXL Cold's code; R40 "-0°/-5°". Two ranges differ from the 2024–25 PDF and stay as they are (the owner's call, 12 December 2026): Racing Glide Blue −15/−8 (PDF −18/−8) and RX52 −3/0 (PDF −4/0). Do not raise them again. |
| Start | www.startskiwax.com (redirects to /fi) | The category lists are all empty ("Category is empty"): read the product pages by number, `/en/skiwaxes/<group>/product/<n>/`, n from 1 to about 4500 | Start Skiwax Oy, Lahti, restarted the brand in 2025. Two PDF guides sit among the numbered pages (405, 406). Many lines are fluorinated though the name may not say so (RF = Racing Fluor, BWLF, BM Fluor): read the subtitle. SG Purple and SG Blue's pages have the ranges swapped against Start's guide; the owner chose the guide. |
| Holmenkol | www.holmenkol.com | No sitemap or feed: the 9 SNOW category pages, then each product page | Each product has a table: iron range (keep the lower end), range, snow type, Alpine/Nordic. Glide ranges are snow temperature, grip and klister ranges air. Text and table disagree on a few waxes. "FF" means fluoro-free. No written guide (videos on YouTube); catalogues on cloud.eimermacher.de, not allowed. |
| Vola | vola-racing.com (vola.fr redirects; www.vola-racing.com is not allowed) | The French sitemap's wax pages, plus the PDFs the site hosts: Catalogue officiel, Livret Tech' Nordique, Catalogue Technik' | Glide ranges are air, propulsors and grip are snow (the booklet says so). Iron temperatures only in the catalogue PDF's two-column tables: check each one by eye. Much of the range is alpine. |
| Dominator | dominatorwax.com | Shopify `products.json`; guides and the technical-education PDF on the same host; tech sheets are images | Glide only, no grip wax. The iron figure on a label is a "MAX TEMP.", not a setting. Its guides, labels and pages disagree in places (FFC 2B/2C 135 vs 130 °C). Leans alpine but sells nothing as alpine-only. |
| Hertel | www.hertelskiwax.com (hertelwax.com redirects) | Shopify; the WAXFAX PDF on cdn.shopify.com | Alpine only ("not in the XC wax business"): left out under the owner's rule. |
| Fast Wax | skifastwax.com (the owner found it, 12 December 2026) | Shopify `products.json?limit=250&page=N`: 18 products in 2026 | fastwax.com is a car-care company. Ranges are °F ("Temperature Range", the HS bars' "Peak Range"), with no word for air or snow; iron temperatures in °F on the HS bars only. The HS waxes are sold as 500 g "Shop Bar"s (stored without that). Everything is non-fluorinated. 17 added (`20261278000000`). |
| Guru | skiwax.ca/collections/guru (a shop: Guru has no site of its own) | Shopify `products.json?limit=250` on that collection | The one exception to "only the maker's own print" (the owner's call, 12 December 2026): 17 added (`20261279000000`). Ranges in the title and the text; where they differ the owner chose the text. No maker's steps: the application lines are the shop's. Fluoro not stated. |
| Optiwax | www.optiwax.fi | Product pages, in Finnish (Lämpötila = range, Raudan lämpötila = iron) | Best known for glide tape, which has no app type (the owner left the tapes out). The Fluor Powder and Fluor Block lines are fluoro, though the pages never say "fluoro" in English. A title and its text can differ (OXLN, OXPN): the owner chose the text. |
| Red Creek | redcreek.se | Product pages have no description: the range is in the title and on the label in the maker's own photo | Swedish; mostly roto brushes and tools. Titles carry the range and size, and a title and its label can differ: the owner chose the label. Names are stored without range or size, except two Grön Racing 90 ml that differ only by range. |

**Sites that throttle.** Toko shows an anti-robot page after two or three
requests even in German; Vauhti answers "One moment, please…" partway through
its product feed. Spread their pages over time (one reader, long pauses) or
ask the owner to save the pages from Chrome as PDF. Never retry fast or
disguise the request. Swix, Maplus, Skigo, Star, Rex, Holmenkol, Vola and
Dominator read without trouble in 2026.

## Step 3: turn words into values

The snow type rule in the `wax-box` skill ("Snow types are the eight…") is the base.
The December 2026 pass added these readings; keep them unless the owner
changes one:

- **"All snow types"** in any language ("Per tutti i tipi di neve", "alla
  snötyper", "kaikilla lumi- … olosuhteilla", "alle Schneearten") → all
  eight.
- **"All conditions"** ("Tutte le condizioni", "alla fören", "alla
  förhållanden") → all eight, the same.
- **"All snow types, best for X"** or "For X. For all conditions." → X alone.
- **"All snow types, except X"** → all eight less X (Skigo FFR Liquid Blue:
  not for wet snow turned frozen → all but icy).
- **"Various snow conditions"** is not "all": leave it blank.
- **"New, falling" / "new"** → falling, fresh_set. **"Fine-grained"** →
  fine_grained. **"Old", "transformed", "coarse-grained", "in
  transformation"** → transformed. **"Moist" or "wet" snow** → wet. **"Ice",
  "hard snow", "glazed"/"shiny tracks"** → icy. **"Artificial"** →
  man_made. **"Dirty"** → dirty.
- **Temperature words are not types**: "cold snow", "dry and cold", "warm
  snow conditions", "normal cold winter snow", "very cold climates",
  "abrasive" (unless the maker names artificial snow).
- **What the wax is, not the snow**: "training wax", "base for other
  sticks", "for critical no-wax conditions" → blank.
- **A cold-applied wax** (pressed onto a wool roto brush, no iron) gets
  `roto_wool = true` and no iron temperature, from the maker's own words.
  Never infer it from a name: GM Block Racing Base looked like an ironed
  wax and was not.

Humidity percentages ("40%–90%") are not mapped: the app's three humidity
bands have no percentages to match against.

## Step 4: write, apply, record

1. One migration per maker or per run, `supabase/migrations/<next
   version>_<what>.sql`. The header comment names each source and the date
   read, and every group of ids carries the quote it came from. Also list
   what was left blank and why.
2. Data only, no schema: safe for the live app, so apply it at once with
   MCP `apply_migration`, then set its version in
   `supabase_migrations.schema_migrations` to the file's (CLAUDE.md,
   Migrations), then `get_advisors` (only `set_catalogue_photo` and
   `set_wax_details` are expected).
3. Check it took: count the rows that changed.
4. Lint, typecheck, test, build; commit; one pull request for the run.

5. **Record the check** on Admin → Sources, for every source read, even one
   with nothing new or one that could not be read (say so): one row each,
   `insert into source_checks (source_id, checked_on, changes) select id,
   current_date, '…' from external_sources where name = '…'`. A new maker or a
   moved site changes its `external_sources` row too, in the same migration.
   Read that table first (Step 1): the owner may have added notes or links.

## Step 5: tell the owner

In plain words, naming the application first for any step they take:

- how many waxes were filled, per maker, and with what;
- what was left blank, grouped by reason (no wording on the page, page not
  found, site unreachable);
- every place a maker's page now disagrees with the catalogue, for them to
  decide;
- what only they can supply (label photos, a new catalogue PDF).

## December 2026, for comparison

**Second pass, 11 December 2026: new waxes and application steps.** Six
readers covered 17 makers in about fifteen minutes. Waxes found that the
catalogue lacked, before the owner's no-fluoro, no-alpine rule: Dominator
48, Hertel 9 (all alpine), Maplus 10, Skigo 4, Star 6, Rex 76 (24 of them
old fluoro on the importer's site), Rode 13, Masterwax 0, Vola 98,
Holmenkol 60, Swix 63, Toko 4 (blocked), Vauhti 91 (throttled), plus
Optiwax, Red Creek and Start. Four Vauhti waxes in the catalogue had left
Vauhti's site (HF Mid Quick Glide, LF Polar Liquid, UP Universal, PURE UP
Cold Liquid): ask before marking them Discontinued. Star K6 Silver's site
says 0/+10, its 2026–27 catalogue +2/+6. The best application guides were
Maplus's manual, Swix's wax manual, Vola's Livret Tech' Nordique and
Dominator's guides; Rex prints almost none and Vauhti's guides were not
reached.

How it ended (`20261274000000`, `20261275000000`): the owner picked on a
list page (an Artifact with a database, one row per maker and per
disagreement), every maker "Add all" but Start's pine Tar. 19 more fluoro
waxes were caught by name after the readers' filter (Optiwax Fluor, Start
RF/BM Fluor/BWLF/Skin Glide Fluor, Rode Skin Race "PFOA free": PFOA-free is
not fluoro-free). The readers' sitemap is the test of "gone from the maker's
site". The makers' application texts were put into plain English by one
helper, faithful and without maker names, and stored per wax as
`products.maker_steps`, shown folded as The maker's steps. Next year: build
the list page the same way, filter fluoro by name and subtitle as well as by
the fluoro field, and check new names against the catalogue's (Vauhti's
"KS Base Klister" was the catalogue's "KS Base").

**Third pass, 12 December 2026: steps for the older waxes**
(`20261277000000`). The guides saved in the second pass (the readers'
`instructions.md` and raw pages) were turned into steps for waxes already in
the catalogue: 429 of 871 without steps got them, 111 texts. A maker's
line-wide guide covers each of its waxes of that kind; a product note that
only says where a wax goes in the layering is not steps. Vauhti's four
how-to pages (`vauhti.fi/en/ski-waxing/…`) read fine one at a time, a
minute apart (the first try met "One moment, please…", the retry after 3
minutes worked). Rex's own grip guide is on the importer's product pages.
Left blank: Toko and HWK (not readable here: ask the owner for PDFs),
Holmenkol, Optiwax and Red Creek (they print almost no steps), klisters
where a guide gives only the zone preparation, and Dominator's glide blocks
(the owner's call: general ironing rules are not a sheet for a wax). The
owner's choices where a maker disagreed with itself: a wool roto at about
1500 rpm, base klister spray dries 10 to 15 minutes. A review page (an
Artifact listing each text with its waxes, and each blank with its reason)
went to the owner before anything was saved, as the live app shows the
column at once.

**First pass, the snow types:**

Before the pass, 278 shared waxes (304 items with the cleaners) had no snow
types. Maplus's pages filled 32 (`20261265000000`) and six helpers read the
other makers in one sitting, filling 74 more (`20261266000000`): 172 waxes
were left blank, every one for a reason the migration lists. Most of the
blanks are pages that name only temperatures, Rex (no snow types printed),
HWK (shop unreachable), Masterwax's cold waxes, Rode and Start. The
scratchpad notes of that run are not kept; the migrations carry every quote.
