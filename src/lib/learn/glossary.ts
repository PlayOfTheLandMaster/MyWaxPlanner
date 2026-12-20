// Learn → Glossary: the words of waxing, in plain language, A to Z.
//
// Two sources, so they cannot drift apart:
//   * every How? explanation under a waxing step (lib/recommend/how.ts), as is;
//   * each snow type's explanation (SNOW_TYPE_HELP), filed as "Snow type: …",
//     the same words the Snow type pull-downs show;
//   * the words below, which the app's screens use and a newcomer may not
//     know. The owner asked for terms to be added "as they arise": when a word
//     confuses someone, or a new screen or step brings one in, add it here.
// Plain text only, never HTML. Pure, so it can be tested.

import { HOWS } from "@/lib/recommend/how";
import { SNOW_TYPE_HELP, SNOW_TYPE_LABELS } from "@/lib/catalogue/labels";
import { SNOW_TYPES } from "@/lib/catalogue/vocab";

export type Term = { term: string; text: string };

const WORDS: Term[] = [
  {
    term: "Air temperature range",
    text: "The range printed on most wax packaging: most makers rate their waxes by air temperature. The app matches it with the forecast's air temperature, which is how most waxes are chosen.",
  },
  {
    term: "Snow temperature range",
    text: "The snow temperatures a wax works in, from a brand that rates by snow temperature or from your own Your snow range. Used only on days you measure the snow.",
  },
  {
    term: "Snow temperature (estimated or measured)",
    text: "The forecast's estimate of how cold the snow surface is. If you measure it with a snow thermometer and type your reading into Today's Skiing Conditions, it counts as measured, and waxes with a snow range are matched on snow.",
  },
  {
    term: "Snow thermometer",
    text: "A small probe thermometer for measuring the snow itself, which is often colder than the air. Push the tip a few centimetres into the snow in the track, shade it from the sun, and read it once the number stops moving, after about a minute. Snow is never warmer than 0 °C. Type the reading into Today's Skiing Conditions, and waxes with a snow range are matched on snow.",
  },
  {
    term: "Snowball test",
    text: "Squeeze a handful of snow. If it falls apart, the snow is dry; a loose ball is mid; if it packs into a wet ball, it is wet. Wet snow needs warmer wax and more structure.",
  },
  {
    term: "New snow",
    text: "Snow that is falling, or fresh and settled. Its sharp crystals need a harder, colder wax than the temperature alone suggests.",
  },
  {
    term: "Old or transformed snow",
    text: "Snow that has thawed and refrozen, been groomed many times, or turned icy, wet, dirty or man-made. Its rounded grains wear wax faster. Some waxes print a second range for it.",
  },
  {
    term: "Glazed track",
    text: "A track polished icy by sun, rain or many skiers, then frozen. It wears glide wax off fast, so a harder (colder-rated) glide wax lasts better, and klister grips where hardwax slips.",
  },
  {
    term: "In track or out of track",
    text: "In track is the machine-set classic track or the groomed skate lane; out of track is the snow beside it, softer or less packed. A wax can run or grip differently in each, which the rating card lets you note.",
  },
  {
    term: "Glide zone",
    text: "The parts of the ski in front of and behind the grip zone (on a skate ski, the whole base). It gets glide wax only.",
  },
  {
    term: "Grip zone (kick zone)",
    text: "The middle of a classic ski, under and in front of the binding, that presses into the snow when you kick. It gets grip wax, klister or skin care, never glide wax.",
  },
  {
    term: "Structure",
    text: "The fine pattern of grooves ground or pressed into the base. It lets water run off so the ski doesn't stick, which matters most on wet snow. Wax must be brushed out of it.",
  },
  {
    term: "Glide wax",
    text: "Wax for the glide zone that makes the ski run faster. It comes as a block (ironed in), a liquid or paste (wiped on), a powder or a top coat.",
  },
  {
    term: "Graphite base",
    text: "A hard glide wax with graphite in it, ironed in first, scraped and brushed, with the day's glide wax ironed on top. It seals off the old wax, helps the day's wax hold and repels dirt. The app suggests it under every race wax, and on dirty, icy, old or man-made snow, when it is in your wax box and its temperature range reaches the day's. Some black bases are made with molybdenum instead of graphite and do the same job; the plan calls those a base wax.",
  },
  {
    term: "Hydrocarbon (paraffin) wax",
    text: "The basic glide wax, made from paraffin. Durable and inexpensive; the app's first choice for everyday skiing.",
  },
  {
    term: "Synthetic wax",
    text: "A glide wax made from synthetic, fluorocarbon-free ingredients for better speed, mostly for racing.",
  },
  {
    term: "Liquid glide",
    text: "Glide wax in a bottle: wiped on, left to dry, then corked and brushed. Quick and needs no iron, though it wears off sooner than ironed wax.",
  },
  {
    term: "Paste glide wax",
    text: "Glide wax in a tube or tin, rubbed on and polished. A quick option without an iron.",
  },
  {
    term: "Top coat",
    text: "A thin, fast layer (liquid, block or powder) put over the temperature wax, usually for a race.",
  },
  {
    term: "Grip wax (kick wax, hardwax)",
    text: "A firm wax for the grip zone of classic skis. It lets the ski grip the snow when you push down and glide when you don't. Colder snow needs a harder wax.",
  },
  {
    term: "Klister",
    text: "A sticky grip wax in a tube, for icy, old or wet snow where hardwax won't hold. Applied thinly and warmed smooth.",
  },
  {
    term: "Binder",
    text: "A thin, tough first layer in the grip zone that makes the grip wax over it last longer, especially on abrasive snow.",
  },
  {
    term: "Hand polishing or roto polishing",
    text: "Polishing by hand (cork, felt and a nylon brush) is slower and makes little heat, but cannot harm the base and fits in a pocket: plenty for one pair once a week. A roto polisher on a drill (wool, fleece or nylon) does a pair in seconds and its friction heat bonds liquid glide deeper for a longer-lasting, glossier finish, but it costs more, needs a drill, and can overheat or glaze the base if held still or pressed too hard. Worth it for several pairs or regular racing.",
  },
  {
    term: "Polisher (wax polisher)",
    text: "A soft finishing tool, such as a long-hair merino wool roto brush, a roto fleece or a fine nylon brush, used at the end of waxing. Spun on a drill, the wool or fleece makes just enough friction heat to bond a thin film of dried liquid glide into the base; it buffs away the hazy, chalky residue left as the solvent dries, for a glossy finish; and by leaving only a thin layer it keeps the base's structure open, so water drains away under the ski.",
  },
  {
    term: "Skin skis",
    text: "Classic skis with a strip of mohair or synthetic skin in the grip zone instead of grip wax. They need cleaning and skin care rather than kick wax.",
  },
  {
    term: "Fluoro (fluorocarbon)",
    text: "Fluorinated wax (low- or high-fluoro) glides well on wet snow, but its chemicals persist in nature. It is banned in FIS and most national races, so the app never suggests it for a race. A fluoro glide wax has its own type, Fluorocarbon; any other wax shows its fluoro mark as a small label: Fluoro-free, Low fluoro or High fluoro.",
  },
  {
    term: "Cold-applied wax",
    text: "A glide wax made to go on without an iron. The block is pressed against a wool roto brush, which picks the wax up, and the brush is run from tip to tail along the base, usually six to nine times; a clean wool brush polishes it after. No scraping. Not every block is cold-applied: some look the same and still need an iron, so the app goes by what the maker says. When a wax is cold-applied, the plan's steps say so and name the wool roto brush.",
  },
  {
    term: "Iron temperature",
    text: "The heat to iron a block wax in at. Too hot can burn the base; too cool and the wax doesn't soak in. The app uses the maker's figure, or your own where the maker gives none.",
  },
  // From the makers' own application steps (the catalogue pass of 11 December
  // 2026): what they say over and over, with no maker's name.
  {
    term: "Finish powder: how to apply",
    text: "Put it on over a glide wax that has been ironed, scraped and brushed. Sprinkle a thin, even layer along the glide zone, then iron it in with one slow pass from tip to tail, or rub it in with a cork or felt where the maker says no iron. Let the ski cool, then brush with the brush the maker names.",
  },
  {
    term: "Saturating the base",
    text: "New or newly ground skis drink a lot of wax. Iron in a soft base wax, let it cool, scrape and brush, and repeat several times before the first race wax goes on. A hot scrape now and then does the same for skis in use.",
  },
  {
    term: "Letting the wax cool",
    text: "Most makers say to wait before scraping an ironed wax: at least 10 to 15 minutes, until the ski is at room temperature. Scraping warm wax pulls it back out of the base. A hot scrape is the one exception: there the wax is scraped off at once, on purpose.",
  },
  {
    term: "Drying time (liquid glide)",
    text: "A liquid glide must dry before it is brushed or polished, so its solvent can leave: a few minutes for some, 15 minutes or more for most, longer when cold. The bottle says how long. Brushing it wet wipes the wax off with the solvent.",
  },
  {
    term: "Granules or drops (machine wax)",
    text: "Wax sold as small beads or pellets, made for the waxing machines in shops and rental workshops. At home, a block of the same wax is easier to use with an iron.",
  },
  {
    term: "Anti-ice spray",
    text: "A spray for the grip zone that stops snow freezing onto grip wax, a skin or a fishscale pattern, on days when it balls up. It is not a grip wax: spray it on, let it dry, and wipe off what is left on the surface.",
  },
  {
    term: "The maker's steps",
    text: "Under some waxes, on a wax's page, on the plan and while waxing: how the maker of that wax says to put it on, taken from its own site or catalogue and put into plain English. The app's own steps come first; the maker's are there to check against the label.",
  },
];

// How? names are phrased for a step ("Applying klister"); in an A-to-Z list
// they are filed under the word itself, so "Klister: how to apply" sits next
// to "Klister". A How? not named here keeps its own name.
const FILED_AS: Record<string, string> = {
  "Marking the grip zone": "Grip zone: marking",
  "Cleaning the base": "Base cleaning",
  "Metal brush (opening the structure)": "Metal brush",
  "Applying a liquid glide": "Liquid glide: how to apply",
  "Crayoning or dripping": "Crayoning or dripping wax",
  "Ironing wax in": "Ironing wax",
  "Clearing the groove": "Groove scraper",
  "Polishing with fibertex": "Fibertex",
  "Adding rills": "Rills",
  "Sanding the grip zone": "Grip zone: sanding",
  "Applying klister": "Klister: how to apply",
  "Smoothing klister": "Klister: smoothing",
  "Grip wax in layers": "Grip wax: building layers",
  "A cover layer": "Cover layer",
};

/** Every term, A to Z (ignoring case). Each How? explanation is in it; a term written here first wins. */
export function glossary(): Term[] {
  const seen = new Set<string>();
  const all: Term[] = [];
  const snow = SNOW_TYPES.map((t) => ({ term: `Snow type: ${SNOW_TYPE_LABELS[t]}`, text: SNOW_TYPE_HELP[t] }));
  for (const t of [...WORDS, ...snow, ...HOWS.map((h) => ({ term: FILED_AS[h.term] ?? h.term, text: h.text }))]) {
    const key = t.term.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    all.push(t);
  }
  return all.sort((a, b) => a.term.localeCompare(b.term, "en", { sensitivity: "base" }));
}
