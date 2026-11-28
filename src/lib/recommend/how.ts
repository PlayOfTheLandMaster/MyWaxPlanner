// "How?" under a waxing step: what each technique in it means and how to do
// it, for a skier who has not done it before (the owner: "Cork it in, then
// brush with horsehair" assumes the skier knows what corking in is).
//
// Worked out from the step's own words rather than stored with it, so plans
// saved before this existed get the explanations too. The engine writes every
// step from a fixed set of phrases (lib/recommend/engine.ts, procedure), so
// matching on them is exact; a test checks every phrase the engine can write.
// Pure, so it can be tested.

export type How = { term: string; text: string };

// In working order; each explanation shows once per step.
export const HOWS: { match: RegExp; term: string; text: string }[] = [
  {
    match: /clamp the skis/i,
    term: "Profile or vise",
    text: "Lay the ski base-up in the waxing profile and tighten the clamps at tip and tail, so it can't slide while you work.",
  },
  {
    match: /mark the grip zone/i,
    term: "Marking the grip zone",
    text: "The grip (kick) zone is the middle of the ski, under and in front of the binding. Mark its ends on the sidewall with tape or a marker, so glide wax stays off it.",
  },
  {
    match: /hot scrape/i,
    term: "Hot scrape",
    text: "Iron a soft wax on as for a normal waxing, then scrape it off at once, while it is still warm and soft. The warm wax lifts dirt and old wax out of the base.",
  },
  {
    match: /clean the base with/i,
    term: "Cleaning the base",
    text: "Spray or wipe the cleaner onto the base, then wipe tip to tail with a clean paper towel or fiberlene until it comes away clean. Let it dry before waxing.",
  },
  {
    match: /open the structure|brass brush|steel brush|combi \(metal side\)/i,
    term: "Metal brush (opening the structure)",
    text: "The base has fine grooves (the structure) that let water run off. Brush with the brass or steel brush, tip to tail, in firm strokes, to clear old wax out of them.",
  },
  {
    match: /thin, even coat/i,
    term: "Applying a liquid glide",
    text: "Shake the bottle, then run a thin line of wax down each side of the groove and spread it evenly with the applicator over the whole glide zone. Thin is better: more doesn't glide better.",
  },
  {
    match: /crayon or drip/i,
    term: "Crayoning or dripping",
    text: "Crayon: rub the block on the base like a crayon, in a thin layer. Drip: hold the block against the hot iron and let the melted wax drip along each side of the groove.",
  },
  {
    match: /iron it in|iron in /i,
    term: "Ironing wax in",
    text: "Set the iron to the temperature given. Move it from tip to tail in one slow, steady pass, about 10 cm a second, leaving a molten strip behind. Never stop on one spot: that can burn the base. If it smokes, the iron is too hot.",
  },
  {
    // Grip wax gets its own cork: glide wax on it would ruin the grip, and grip wax on a glide cork would slow the ski.
    match: /corking each smooth|cork it lightly/i,
    term: "Corking in (grip wax)",
    text: "Rub a cork kept for grip wax (not the one you use on glide wax) firmly over each thin layer, in short strokes along the ski. It warms the wax and smooths it into an even, slightly glossy film.",
  },
  {
    match: /cork/i,
    term: "Corking in",
    text: "Rub a clean cork (not used on grip wax) firmly back and forth along the waxed area, tip to tail, in short strokes. The friction warms the wax and works it into the base. Keep going until the surface looks even and slightly glossy, about 30 seconds per section.",
  },
  {
    match: /scrape with|plexi scraper/i,
    term: "Scraping",
    text: "Hold the plexi scraper at a slight angle, leaning away from you, and pull it from tip to tail in long, even strokes. Keep going until only a very thin film of wax is left and no more flakes come off.",
  },
  {
    match: /groove scraper|clear the groove/i,
    term: "Clearing the groove",
    text: "Run the rounded edge of the groove scraper down the groove in the middle of the base, tip to tail, to lift the wax out of it.",
  },
  {
    // The owner's research: Swix School and club guides on buffing a liquid glide.
    match: /buff it in with the/i,
    term: "Buffing a liquid glide",
    text: "Once the liquid glide is completely dry, run the spinning brush or fleece along the base with light to medium pressure, the drill turning from tip to tail. The gentle friction heat bonds a thin film of wax into the base for a more durable finish, buffs away the hazy residue left as the solvent dries, and leaves the structure open so water drains away. Too much pressure or speed can glaze the base. Keep one brush or fleece for each wax family, so waxes don't mix. Some waxers skip this and just brush; it is optional.",
  },
  {
    match: /polishing roto brush/i,
    term: "Polishing roto brush",
    text: "A soft roto brush for a drill, used like the long-hair wool roto or a roto fleece to buff a dried liquid glide into the base and polish it. Light pressure, tip to tail, always moving so heat never builds in one spot; wear safety glasses.",
  },
  {
    match: /roto fleece/i,
    term: "Roto fleece",
    text: "A soft fleece roller for a drill, used like the long-hair wool roto to buff a dried liquid glide into the base. Light pressure, tip to tail, always moving so heat never builds in one spot; wear safety glasses.",
  },
  {
    // Shops describe long hair (about 20 mm) for the final polish.
    match: /(polish|buff it in) with the long-hair wool roto/i,
    term: "Long-hair wool roto brush",
    text: "A wool roto brush with long fibres (about 20 mm), for the final polish after a liquid glide or a block wax. Hold it lightly against the base, drill at about 1,500–2,000 RPM, and move from tip to tail until the base has an even sheen, keeping it moving: held still, it can overheat or glaze the base. Wear safety glasses.",
  },
  {
    // Swix's own instructions for its TST series, the waxes made for roto wool.
    match: /(short|long)-hair wool roto brush|wool roto brush/i,
    term: "Wool roto brush",
    text: "A wool brush on a drill that puts a hard wax on without an iron; the short-hair kind (about 12 mm) is the one for this. Load it by touching the block to the spinning wool for a few seconds, then run it along the base with light pressure, back and forth from tip to tail, with the drill at about 1500 RPM. Swix says to do both twice. Keep it moving steadily: held in one spot it can overheat the base. Wear safety glasses.",
  },
  {
    match: /roto brush/i,
    term: "Roto brush",
    text: "Fit the brush to a drill, hold it lightly against the base and move tip to tail at walking pace, with the brush turning toward the tail. Keep it moving: held in one spot it can overheat or glaze the base. Wear safety glasses: wax dust flies.",
  },
  {
    match: /nylon/i,
    term: "Nylon brush",
    text: "Brush tip to tail in firm, overlapping strokes to clear wax left in the structure after scraping. Done when the base shows a satin sheen.",
  },
  {
    match: /horsehair/i,
    term: "Horsehair brush",
    text: "The soft finishing brush. Brush tip to tail in long, light strokes, 10 to 15 of them, to take off the last fine wax and leave the base clean and satiny, not shiny or sticky.",
  },
  {
    match: /fibertex/i,
    term: "Polishing with fibertex",
    text: "Fibertex is a fine, non-scratch pad. Rub it lightly tip to tail along the base until the surface is smooth and evenly glossy.",
  },
  {
    match: /fiberlene/i,
    term: "Fiberlene",
    text: "Lint-free waxing paper. Wipe the base tip to tail with a fresh piece to lift loose wax and dust after brushing, or to wipe off a cleaner.",
  },
  {
    match: /structure tool|rills/i,
    term: "Adding rills",
    text: "Press the structure tool on the base and pull it tip to tail in one straight, steady stroke. The fine lines it leaves break the suction of wet snow. They wear away after a few outings.",
  },
  {
    match: /sand the grip zone/i,
    term: "Sanding the grip zone",
    text: "Wrap 100–120 grit sandpaper round a cork or block and sand the grip zone lightly, tip to tail, until it looks evenly matte. It helps the grip wax hold.",
  },
  {
    match: /herringbone or ladder/i,
    term: "Applying klister",
    text: "Warm the tube in your hands or by a heater, then squeeze short dashes in a herringbone (V) or ladder pattern down each side of the groove. Thin dashes: it spreads.",
  },
  {
    match: /thumb or the klister spatula/i,
    term: "Smoothing klister",
    text: "Spread the dashes into one thin, even layer with your thumb or the spatula, working along the ski. It doesn't need to be perfect. Leaving it outside lets it set at snow temperature.",
  },
  {
    match: /heat gun/i,
    term: "Heat gun",
    text: "Hold it 10–15 cm above the base, moving all the time, until the wax or klister just turns glossy and flows smooth. Never hold it still: it can lift the base.",
  },
  {
    match: /in thin layers/i,
    term: "Grip wax in layers",
    text: "Rub the wax on like a crayon in a thin, even layer over the grip zone, then smooth it. Several thin layers last longer and grip better than one thick one.",
  },
  {
    match: /thin cover of/i,
    term: "A cover layer",
    text: "A thin layer of hard wax over cold klister. It keeps new snow from sticking to the klister. Rub it on lightly and cork it smooth without pressing hard.",
  },
  {
    match: /skins/i,
    term: "Skin care",
    text: "Brush the skins clean with a soft brush in the direction of the hairs, then spray or wipe the product evenly along them and let it dry before skiing.",
  },
];

/** What each technique in a step means and how to do it; none when the step needs no explaining. */
export function howTo(step: string): How[] {
  const seen = new Set<string>();
  const out: How[] = [];
  // "Finish with the roto brush (nylon then horsehair)": those are the roto's brushes, not hand brushes.
  const roto = /roto brush/i.test(step);
  for (const h of HOWS) {
    if (roto && (h.term === "Nylon brush" || h.term === "Horsehair brush")) continue;
    // A wool roto step gets the wool explanation, not the nylon/horsehair one; a polish
    // step gets the long-hair one only, and a polish after corking keeps the cork too.
    if (h.term === "Roto brush" && (seen.has("Wool roto brush") || seen.has("Long-hair wool roto brush"))) continue;
    if (h.term === "Wool roto brush" && seen.has("Long-hair wool roto brush")) continue;
    if (h.term === "Roto brush" && (seen.has("Roto fleece") || seen.has("Polishing roto brush"))) continue;
    // A grip-wax step gets the grip cork only, never the glide one.
    if (h.term === "Corking in" && seen.has("Corking in (grip wax)")) continue;
    if (h.match.test(step) && !seen.has(h.term)) {
      seen.add(h.term);
      out.push({ term: h.term, text: h.text });
    }
  }
  return out;
}
