---
name: catalogue-refresh
description: The yearly check of the shared wax catalogue against the makers' own pages — temperature ranges, iron temperatures, snow types and how a wax is applied. Load when the owner asks for the annual refresh, asks which waxes are missing a figure, or asks to check a maker's waxes.
---

# Refreshing the shared wax catalogue

The owner's plan: once a year, before the season (October is a good time),
check every shared wax against its maker's own pages. Makers change their
pages between seasons: Maplus added ranges to four lines after 6 December 2026,
and its blocks gained a printed snow type. This is how the December 2026 pass
was done, so the next one can repeat it.

## The rules that do not change

- **The maker's own print is the only source** (CLAUDE.md, "Adding to the
  shared catalogue"): its site, its catalogue PDF, or a photo of its label.
  A shop's page may fill a gap only where CLAUDE.md says so (skiwax.ca, ranges
  and snow types only, never over a maker's figure). A chatbot's answer is a
  to-do list, never a source. Never fill a figure from memory.
- **Fill gaps; never overwrite quietly.** Every update is guarded so it only
  touches an empty value (`cardinality(snow_types) = 0`, `iron_temp_c is
  null`, `temp_min_c is null`), and matched by the wax's `id`, never by name
  alone. Where a maker's page now *differs* from the catalogue, do not change
  it: list it for the owner, with both figures and the page, and ask.
- **New waxes need the owner's word.** A refresh fills in what is there; a
  wax the maker has added since is offered to the owner, not added.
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
| Masterwax | The owner's 2025 catalogue PDF (`2025_Masterwax_Catalog.pdf`, also on cdn.shopify.com) | `pdftotext -layout` | Every Masterwax site is blocked here. Ask the owner for the new year's catalogue. |
| HWK | www.skiwax.tirol/en (HWK's own shop) | product pages | **HWK is not Holmenkol**: holmenkol.com has none of these waxes. skiwax.tirol was unreachable in December 2026; check it first, and ask for a network allowance only if it is refused by the proxy. |
| Rode | rode.it | — | Unreadable here (CLAUDE.md, "A chatbot's wax list"). Label photos from the owner. |
| Start | — | — | Not on this environment's allowed hosts. Label photos, or ask the owner whether to allow its site. |

## Step 3: turn words into values

The snow type rule in CLAUDE.md ("Snow types are the eight…") is the base.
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

## Step 5: tell the owner

In plain words, naming the application first for any step they take:

- how many waxes were filled, per maker, and with what;
- what was left blank, grouped by reason (no wording on the page, page not
  found, site unreachable);
- every place a maker's page now disagrees with the catalogue, for them to
  decide;
- what only they can supply (label photos, a new catalogue PDF).

## December 2026, for comparison

Before the pass, 278 shared waxes (304 items with the cleaners) had no snow
types. Maplus's pages filled 32 (`20261265000000`) and six helpers read the
other makers in one sitting, filling 74 more (`20261266000000`): 172 waxes
were left blank, every one for a reason the migration lists. Most of the
blanks are pages that name only temperatures, Rex (no snow types printed),
HWK (shop unreachable), Masterwax's cold waxes, Rode and Start. The
scratchpad notes of that run are not kept; the migrations carry every quote.
