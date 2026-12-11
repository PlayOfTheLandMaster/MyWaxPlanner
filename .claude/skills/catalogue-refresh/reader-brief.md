# Brief for reading wax makers' websites (read-only)

Goal: for each maker assigned to you, find (1) waxes the maker sells that are NOT already in our
catalogue, with their printed figures, and (2) the maker's own instructions for applying its products.

Rules (strict):
- Read ONLY the maker sites named in your task. The maker's own print is the only source. Never fill a
  figure from memory or from a shop. If a page has no figure, write "not printed".
- Quote the maker's words in the page's language, with the URL, for every figure and every instruction.
- Do NOT edit any repository, and do NOT touch any database. You only read the web and write files in
  your own output folder.
- Save raw pages (HTML/JSON/PDF text) under your output folder in raw/ so a quote can be re-read.
- Cross-country (nordic) waxes are what matters most. Include alpine/snowboard glide waxes too, but mark
  them "alpine_only": true when the maker sells them only for alpine/snowboard.
- Skip clothing, bags, tools (irons, brushes, scrapers, rotos), and gift sets/kits that only bundle
  waxes already listed separately. Note tools-only makers as such.
- Shopify sites: try /products.json?limit=250&page=N first. WordPress: /wp-json/wp/v2/pages or sitemap.xml.
  If a site shows an anti-robot page or blocks you, say so and stop on that site; do not try other hosts.

App categories (pick one per wax): base_prep, hydrocarbon, synthetic, liquid_glider, paste_glider, powder,
fluorocarbon, top_coat, hardwax, klister, binder, grip_spray, grip_tape, skin_care, base_cleaner,
wax_remover, fluoro_remover, skin_cleaner, citrus_solvent.
Snow types the app knows (map maker words only when clearly snow type, quote the words): falling,
fresh_set, fine_grained, transformed, icy, wet, dirty, man_made. Temperature words are not snow types.

Output in your folder:
1. new_waxes.json: array of objects
   { "maker", "name", "category", "form" (block/liquid/spray/paste/powder/tube/gel/roll),
     "range_c": [warm, cold] or null, "range_basis": "air"|"snow"|"not stated",
     "old_snow_range_c": [warm, cold] or null, "iron_temp_c": number or null,
     "fluoro": "free"|"low"|"high"|"not stated", "snow_words": "quote" or null,
     "application": "quote of how to apply this product" or null,
     "alpine_only": bool, "url", "quotes": {field: "quote"} }
2. instructions.md: the maker's general application instructions (glide ironing, liquids, powders,
   grip/hardwax, klister, cleaning, skin skis, rotos), quoted with URLs, grouped by technique. Include
   specific figures (iron temps, cooling times, number of layers, brushing order, drying times).
3. report.md: short: sites reached or not, how you read them, counts, anything odd.

Already in our catalogue (do NOT list these again; match loosely by name): read ../existing.txt
(relative to your output folder; i.e. the makers/ folder's existing.txt).
Also read the matching row of the maker table in /home/user/mywaxplanner/.claude/skills/catalogue-refresh/SKILL.md
when your maker is there: it says how that site reads best.
