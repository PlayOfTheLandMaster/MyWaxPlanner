import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { layersFor, noteFor, offText, recommend, scoreProduct, temperatureBasis, temperatureFit, toolKey, trackBoost, type Candidate, type Request, type Rule } from "./engine";
import { howTo } from "./how";

// The rules exactly as the migration seeds them, so the tests check the real defaults.
function seededRules(): Rule[] {
  const sql = readFileSync(join(process.cwd(), "supabase/migrations/20261119000000_default_rules.sql"), "utf8");
  const rows = [...sql.matchAll(/^\s*\((.+)\),?;?$/gm)].map((m) => m[1]);
  const val = (s: string) => {
    s = s.trim();
    if (s === "null") return null;
    if (s.startsWith("'{")) return s.slice(2, -2) ? s.slice(2, -2).split(",") : [];
    if (s.startsWith("'")) return s.slice(1, -1);
    return Number(s);
  };
  return rows
    .filter((r) => !r.startsWith("technique"))
    .map((r) => {
      const parts = [...r.matchAll(/\s*('\{[^}]*\}'|'[^']*'|[^,]+)\s*(?:,|$)/g)].map((m) => val(m[1]));
      return {
        technique: parts[0],
        mode: parts[1],
        layer_role: parts[2],
        snow_temp_min_c: parts[3],
        snow_temp_max_c: parts[4],
        snow_types: parts[5],
        snow_humidity_bands: parts[6],
        product_category: parts[7],
        weight: parts[8],
        notes: parts[9],
      } as Rule;
    });
}

let id = 0;
const wax = (name: string, category: string, min: number | null, max: number | null, more: Partial<Candidate> = {}): Candidate => ({
  id: `p${++id}`,
  created_by: null,
  name,
  category: category as Candidate["category"],
  category_group: ["hardwax", "klister", "binder", "grip_spray", "grip_tape"].includes(category) ? "grip" : "glide",
  form: "block",
  published_temp_min_c: min,
  published_temp_max_c: max,
  temp_min_c: min,
  temp_max_c: max,
  snow_types: [],
  humidity_bands: [],
  layer_roles: [],
  fluoro_status: "fluoro_free",
  iron_temp_c: 130,
  brand: { name: "Brand", temperature_basis: "snow" },
  user_product_id: "u" + id,
  amount_left: "full",
  price: null,
  currency: null,
  buy_url: null,
  ...more,
});

const req = (over: Partial<Request> & { snow?: number; type?: Request["conditions"]["snow_type"] }): Request => ({
  technique: over.technique ?? "skate",
  gripType: over.gripType ?? null,
  mode: over.mode ?? "recreational",
  family: over.family ?? "any",
  ski: over.ski ?? null,
  conditions: {
    snow_temp_c: over.snow ?? -6,
    air_temp_c: null,
    snow_type: over.type ?? "fine_grained",
    snow_humidity_band: "dry",
    air_humidity_band: "mid",
    new_snow_cm: 0,
  },
});

const rules = seededRules();
const allTools = new Set(["iron:", "scraper:plexi", "groove_scraper:", "brush:brass", "brush:nylon", "brush:horsehair", "cork:natural"].map((k) => k));

test("the seeded rules parse", () => {
  assert.ok(rules.length >= 20);
  assert.ok(rules.every((r) => typeof r.weight === "number"));
});

test("temperature fit is best inside the range and fades outside it", () => {
  assert.ok(temperatureFit({ temp_min_c: -10, temp_max_c: -2 }, -6)! >= 0.99);
  assert.ok(temperatureFit({ temp_min_c: -10, temp_max_c: -2 }, -2)! >= 0.8);
  assert.equal(temperatureFit({ temp_min_c: -10, temp_max_c: -2 }, 2), 0);
  assert.equal(temperatureFit({ temp_min_c: null, temp_max_c: null }, -6), null);
});

test("a recreational skate plan is a single temperature wax", () => {
  const roles = layersFor(rules, req({})).map((l) => l.role);
  assert.deepEqual(roles, ["temperature"]);
});

test("a race plan adds cleaning, and a top coat; abrasive snow adds a base", () => {
  assert.deepEqual(layersFor(rules, req({ mode: "race" })).map((l) => l.role), ["cleaning", "temperature", "top_coat"]);
  assert.deepEqual(layersFor(rules, req({ mode: "race", type: "transformed" })).map((l) => l.role), ["cleaning", "base", "temperature", "top_coat"]);
});

test("classic waxable: hardwax on cold new snow, klister with binder on icy snow", () => {
  const cold = layersFor(rules, req({ technique: "classic", gripType: "waxable", snow: -8, type: "fresh_set" }));
  const kick = cold.find((l) => l.role === "kick")!;
  assert.equal([...kick.weights.entries()].sort((a, b) => b[1] - a[1])[0][0], "hardwax");
  assert.ok(!cold.some((l) => l.role === "binder"));

  const icy = layersFor(rules, req({ technique: "classic", gripType: "waxable", snow: -5, type: "icy" }));
  assert.equal([...icy.find((l) => l.role === "kick")!.weights.entries()].sort((a, b) => b[1] - a[1])[0][0], "klister");
  assert.ok(icy.some((l) => l.role === "binder"));
});

test("skin and zero skis get no kick wax; skins get skin care", () => {
  assert.ok(!layersFor(rules, req({ technique: "classic", gripType: "zero" })).some((l) => l.role === "kick"));
  assert.ok(layersFor(rules, req({ technique: "classic", gripType: "skin" })).some((l) => l.role === "skin_care"));
});

test("the best wax in the box wins, and the catalogue only offers better ones", () => {
  const cold = wax("Green", "hydrocarbon", -20, -10);
  const blue = wax("Blue", "hydrocarbon", -10, -3);
  const red = wax("Red", "hydrocarbon", -4, 0);
  const shopBest = wax("Shop blue", "hydrocarbon", -9, -3, { user_product_id: null, amount_left: null, snow_types: ["fine_grained"], humidity_bands: ["dry"] });
  const shopWorse = wax("Shop red", "hydrocarbon", -2, 2, { user_product_id: null, amount_left: null });
  const r = recommend(req({}), rules, [cold, blue, red], [shopBest, shopWorse], [], allTools);
  const temp = r.layers.find((l) => l.role === "temperature")!;
  assert.equal(temp.pick?.product.name, "Blue");
  assert.deepEqual(temp.market.map((m) => m.product.name), ["Shop blue"]);
  assert.equal(r.gaps.length, 0);
});

test("a box with nothing in range says so, and the shared waxes that cover today come first", () => {
  const red = wax("Red", "hydrocarbon", -4, 0);
  const shopBlue = wax("Shop blue", "hydrocarbon", -9, -3, { user_product_id: null, amount_left: null });
  const shopNearly = wax("Shop violet", "hydrocarbon", -4, -1, { user_product_id: null, amount_left: null, snow_types: ["fine_grained"], humidity_bands: ["dry"] });
  const r = recommend(req({}), rules, [red], [shopBlue, shopNearly], [], allTools);
  const temp = r.layers.find((l) => l.role === "temperature")!;
  assert.equal(temp.pick?.product.name, "Red");
  assert.equal(temp.pick?.inRange, false);
  assert.equal(temp.boxFits, false);
  assert.deepEqual(temp.market.map((m) => m.product.name), ["Shop blue"]);
  assert.equal(temp.market[0].inRange, true);

  const fits = recommend(req({}), rules, [wax("Blue", "hydrocarbon", -10, -3)], [], [], allTools).layers.find((l) => l.role === "temperature")!;
  assert.equal(fits.boxFits, true);
});

test("race plans never use fluoro wax, and empty waxes are skipped", () => {
  const fluoro = wax("HF Blue", "synthetic", -10, -3, { fluoro_status: "high" });
  const empty = wax("Empty blue", "synthetic", -10, -3, { amount_left: "empty" });
  const ok = wax("FF Blue", "synthetic", -12, -2);
  const r = recommend(req({ mode: "race" }), rules, [fluoro, empty, ok], [], [], allTools);
  assert.equal(r.layers.find((l) => l.role === "temperature")!.pick?.product.name, "FF Blue");
});

test("Fluoro-free only keeps fluoro wax out of a recreational plan too", () => {
  const fluoro = wax("HF Blue", "hydrocarbon", -10, -3, { fluoro_status: "high" });
  const ok = wax("FF Blue", "hydrocarbon", -16, -7);
  const plain = recommend(req({}), rules, [fluoro, ok], [], [], allTools).layers.find((l) => l.role === "temperature")!;
  assert.equal(plain.pick?.product.name, "HF Blue");
  const strict = recommend({ ...req({}), fluoroFreeOnly: true }, rules, [fluoro, ok], [], [], allTools).layers.find((l) => l.role === "temperature")!;
  assert.equal(strict.pick?.product.name, "FF Blue");
});

test("Fluoro-free only does not name the fluoro type as missing", () => {
  const base = rules.find((r) => r.layer_role === "temperature" && r.product_category === "hydrocarbon" && r.mode !== "race")!;
  const withFluoro = [...rules, { ...base, product_category: "fluorocarbon" }];
  const gap = (ff: boolean) => recommend({ ...req({}), fluoroFreeOnly: ff }, withFluoro, [], [], [], allTools).gaps.find((g) => g.kind === "wax")!.text;
  assert.match(gap(false), /fluoro wax/);
  assert.doesNotMatch(gap(true), /fluoro wax/);
});

test("past ratings in similar snow move a wax up", () => {
  const a = wax("A", "hydrocarbon", -10, -2);
  const b = wax("B", "hydrocarbon", -10, -2);
  const history = [{ snow_temp_c: -5, product_ids: [b.id], glide_rating: 5, grip_rating: null }];
  const r = recommend(req({}), rules, [a, b], [], history, allTools);
  const pick = r.layers[0].pick!;
  assert.equal(pick.product.name, "B");
  assert.ok(pick.reasons.some((x) => x.includes("you rated it")));
});

test("an empty box gives gaps, and a missing tool is named", () => {
  const r = recommend(req({}), rules, [], [], [], new Set([toolKey("brush", "nylon")]));
  assert.ok(r.gaps.some((g) => g.kind === "wax"));
  assert.ok(r.gaps.some((g) => g.kind === "tool" && g.text.startsWith("Wax iron")));
  assert.ok(r.procedure[0].steps.some((s) => s.text.includes("Rub")), "without an iron the wax is rubbed on");
});

test("a kick plan suggests warmer and colder waxes to carry", () => {
  const blue = wax("Blue hardwax", "hardwax", -10, -3);
  const violet = wax("Violet hardwax", "hardwax", -3, 0);
  const green = wax("Green hardwax", "hardwax", -20, -10);
  const r = recommend(req({ technique: "classic", gripType: "waxable", snow: -6, type: "fresh_set" }), rules, [blue, violet, green], [], [], allTools);
  assert.equal(r.layers.find((l) => l.role === "kick")!.pick?.product.name, "Blue hardwax");
  assert.deepEqual(r.carry.map((c) => c.product.name), ["Violet hardwax", "Green hardwax"]);
});

test("price and brand never decide between equally good waxes", () => {
  const shop = (name: string, brand: string, price: number | null, idSuffix: string) =>
    wax(name, "hydrocarbon", -9, -3, {
      id: `tie-${idSuffix}`,
      brand: { name: brand, temperature_basis: "snow" },
      price,
      currency: price === null ? null : "USD",
      user_product_id: null,
      amount_left: null,
    });
  // Same ranges, so the same score. The cheap one and the A-brand one come
  // last by id; they must not jump ahead for being cheap or early in the alphabet.
  const pricey = shop("Pricey", "Zeta", 99, "a");
  const unpriced = shop("No price", "Mid", null, "b");
  const cheap = shop("Cheap", "Alpha", 5, "c");
  const r = recommend(req({}), rules, [], [cheap, unpriced, pricey], [], allTools);
  const temp = r.layers.find((l) => l.role === "temperature")!;
  assert.deepEqual(temp.market.map((m) => m.product.name), ["Pricey", "No price", "Cheap"]);
});

// ---------------------------------------------------------------- air or snow
// Air by default; snow only when the skier measured it and the wax has a snow range.

const airWax = (more: Partial<Candidate> = {}) =>
  wax("Air-rated", "hydrocarbon", -10, -2, { brand: { name: "Vauhti", temperature_basis: "air" }, temp_min_c: null, temp_max_c: null, ...more });
const conds = (more: Partial<Request["conditions"]> = {}): Request["conditions"] => ({
  snow_temp_c: -6,
  snow_temp_estimated: true,
  air_temp_c: -4,
  snow_type: "fine_grained",
  snow_humidity_band: "mid",
  air_humidity_band: "mid",
  new_snow_cm: 0,
  ...more,
});

test("an air-rated wax is judged on the forecast's air temperature", () => {
  const tb = temperatureBasis(airWax(), conds());
  assert.equal(tb?.basis, "air");
  assert.equal(tb?.t, -4);
  assert.deepEqual([tb?.range.temp_min_c, tb?.range.temp_max_c], [-10, -2]);
});

test("a measured snow temperature is used only for a wax with a snow range", () => {
  const withSnow = airWax({ temp_min_c: -8, temp_max_c: -4 });
  assert.equal(temperatureBasis(withSnow, conds({ snow_temp_estimated: false }))?.basis, "snow");
  assert.equal(temperatureBasis(withSnow, conds({ snow_temp_estimated: true }))?.basis, "air", "an estimate is not enough");
  assert.equal(temperatureBasis(airWax(), conds({ snow_temp_estimated: false }))?.basis, "air", "no snow range: air");
});

test("a wax with only a snow range falls back to the estimated snow temperature", () => {
  const snowOnly = wax("Snow-rated", "hydrocarbon", -8, -2); // a snow-rated brand: its label is a snow range
  const tb = temperatureBasis(snowOnly, conds());
  assert.equal(tb?.basis, "snow");
  assert.equal(tb?.estimated, true);
  assert.equal(tb?.t, -6);
});

test("on old snow the air-rated second range is used", () => {
  const twoRanges = airWax({ old_published_temp_min_c: -15, old_published_temp_max_c: -5 });
  const tb = temperatureBasis(twoRanges, conds({ snow_type: "transformed" }));
  assert.equal(tb?.range.old, true);
  assert.deepEqual([tb?.range.temp_min_c, tb?.range.temp_max_c], [-15, -5]);
  assert.equal(temperatureBasis(twoRanges, conds({ snow_type: "falling" }))?.range.old, false);
});

test("an air-rated wax now counts in a plan: picked over one with no range", () => {
  const rules: Rule[] = [
    { technique: null, mode: null, layer_role: "temperature", snow_temp_min_c: null, snow_temp_max_c: null, snow_types: [], snow_humidity_bands: [], product_category: "hydrocarbon", weight: 1, notes: null },
  ];
  const fits = airWax({ name: "Fits the air" });
  const blank = airWax({ name: "No range", published_temp_min_c: null, published_temp_max_c: null });
  const req: Request = { technique: "skate", gripType: null, mode: "recreational", family: "any", conditions: conds(), ski: null };
  const plan = recommend(req, rules, [blank, fits], [], [], new Set());
  const pick = plan.layers.find((l) => l.role === "temperature")?.pick;
  assert.equal(pick?.product.name, "Fits the air");
  assert.match(pick!.reasons.join(" "), /air range −2 to −10 °C covers −4 °C air/);
});

test("a recreational box of liquid glides gets a glide wax (rule 20261228000000)", () => {
  // The owner's case: only Vauhti liquids in the box, +3.5 °C air in Canmore. The default
  // rules left liquid glide out of the recreational glide layer, so nothing was suggested.
  const rule = (category: string, weight: number): Rule => ({
    technique: null, mode: "recreational", layer_role: "temperature", snow_temp_min_c: null, snow_temp_max_c: null,
    snow_types: [], snow_humidity_bands: [], product_category: category, weight, notes: null,
  });
  const hfMid = airWax({ name: "HF Mid", category: "liquid_glider", form: "liquid", published_temp_min_c: -8, published_temp_max_c: 5, fluoro_status: "high" });
  const polar = airWax({ name: "Polar", category: "liquid_glider", form: "liquid", published_temp_min_c: -20, published_temp_max_c: -2 });
  const req: Request = { technique: "skate", gripType: null, mode: "recreational", family: "any", ski: null, conditions: conds({ air_temp_c: 3.5, snow_temp_c: 0, snow_type: "transformed", snow_humidity_band: "wet" }) };
  const without = recommend(req, [rule("hydrocarbon", 2), rule("synthetic", 1)], [hfMid, polar], [], [], new Set());
  assert.equal(without.layers.find((l) => l.role === "temperature")?.pick ?? null, null, "the old rules never looked at liquids");
  const withLiquid = recommend(req, [rule("hydrocarbon", 2), rule("synthetic", 1), rule("liquid_glider", 1)], [hfMid, polar], [], [], new Set());
  assert.equal(withLiquid.layers.find((l) => l.role === "temperature")?.pick?.product.name, "HF Mid");
});

// ---------------------------------------------------------------- How?
test("every step that uses a waxing technique has a How? explanation", () => {
  const everyTool = new Set([
    ...allTools, "profile:", "fibertex:", "heat_gun:", "structure_tool:", "roto_brush:nylon", "roto_brush:wool", "roto_brush:wool_long", "roto_brush:fleece", "roto_brush:polishing", "brush:steel",
  ]);
  const box = [
    wax("Base prep", "base_prep", -10, 0), wax("Cleaner", "base_cleaner", null, null), wax("Hydro", "hydrocarbon", -10, 0),
    wax("Synth", "synthetic", -10, 0), wax("Liquid", "liquid_glider", -10, 0, { form: "liquid" }), wax("Top", "top_coat", -10, 0),
    wax("Powder", "powder", -10, 0, { form: "powder" }), wax("Binder", "binder", -15, 0), wax("Hard", "hardwax", -12, 0),
    wax("Klister", "klister", -10, 2, { form: "tube" }), wax("Skin", "skin_care", null, null, { form: "liquid" }),
    wax("Turbo", "synthetic", -12, -4, { roto_wool: true }),
  ];
  const cases: Partial<Request & { snow: number; type: Request["conditions"]["snow_type"] }>[] = [
    {}, { mode: "race" }, { mode: "race", type: "transformed" }, { snow: -1, type: "wet" },
    { technique: "classic", gripType: "waxable", snow: -8, type: "fresh_set" },
    { technique: "classic", gripType: "waxable", snow: -5, type: "icy" },
    { technique: "classic", gripType: "skin" },
  ];
  const technique = /cork|horsehair|nylon|fibertex|scrape|iron|brush|klister|herringbone|heat gun|rills|structure|sand|clamp|skins|crayon|drip|layers/i;
  let checked = 0;
  for (const c of cases) {
    for (const tools of [everyTool, new Set<string>()]) {
      for (const section of recommend(req(c), rules, box, [], [], tools).procedure) {
        for (const step of section.steps) {
          if (!technique.test(step.text) || /^On snow|^Race: test|cool to room|let the skis cool/i.test(step.text)) continue;
          checked++;
          assert.ok(howTo(step.text).length > 0, `no How? for: ${step.text}`);
        }
      }
    }
  }
  assert.ok(checked > 20, `checked ${checked} steps`);
});

test("How? explains the owner's example, and a roto brush is not a hand brush", () => {
  assert.deepEqual(howTo("Cork it in, then brush with horsehair.").map((h) => h.term), ["Corking in", "Horsehair brush"]);
  assert.deepEqual(howTo("Finish with the roto brush (nylon then horsehair), 5–6 passes each.").map((h) => h.term), ["Roto brush"]);
  assert.deepEqual(howTo("Let the skis cool to room temperature (15–20 minutes)."), []);
  // The glide cork is clean and never used on grip wax; a grip-wax step gets the grip cork instead.
  assert.match(howTo("Cork it in, then brush with horsehair.")[0].text, /^Rub a clean cork \(not used on grip wax\)/);
  assert.deepEqual(howTo("Crayon VR40 in thin layers over the grip zone, corking each smooth.").map((h) => h.term), ["Corking in (grip wax)", "Grip wax in layers"]);
  assert.deepEqual(howTo("Once the klister is cold, add a thin cover of VR40 and cork it lightly — it stops new snow sticking.").map((h) => h.term), ["Corking in (grip wax)", "A cover layer"]);
});

test("a liquid base cleaner is wiped on, never hot scraped; a cleaning wax still is", () => {
  const cleaner = wax("CLEAN & GLIDE", "base_cleaner", null, null, { form: "liquid", brand: { name: "Vauhti", temperature_basis: "air" } });
  const softWax = wax("Base Prep", "base_prep", -10, 0);
  const steps = (box: Candidate[]) =>
    recommend(req({ mode: "race" }), rules, box, [], [], allTools).procedure.flatMap((s) => s.steps.map((x) => x.text));
  const withCleaner = steps([cleaner, wax("Synth", "synthetic", -10, 0)]);
  assert.ok(withCleaner.some((t) => t.startsWith("Clean the base with Vauhti CLEAN & GLIDE")), withCleaner.join("\n"));
  assert.ok(!withCleaner.some((t) => /hot scrape/i.test(t) && /CLEAN & GLIDE/.test(t)), "never ironed or scraped");
  const withWax = steps([softWax, wax("Synth", "synthetic", -10, 0)]);
  assert.ok(withWax.some((t) => t.startsWith("Hot scrape: iron in Brand Base Prep")), withWax.join("\n"));
});

test("a wax made for roto wool goes on with the wool roto, in Swix's steps, when the skier has one", () => {
  const turbo = wax("TS6 Turbo Blue", "synthetic", -12, -4, { roto_wool: true, brand: { name: "Swix", temperature_basis: "snow" } });
  const plan = (tools: Set<string>) => recommend(req({ mode: "race" }), rules, [turbo], [], [], tools);
  const texts = (r: ReturnType<typeof plan>) => r.procedure.flatMap((s) => s.steps.map((x) => x.text));

  const withWool = plan(new Set([...allTools, "roto_brush:wool"]));
  const t = texts(withWool);
  assert.ok(t.some((x) => x.startsWith("Load the short-hair wool roto brush: touch the block of Swix TS6 Turbo Blue")), t.join("\n"));
  assert.ok(t.includes("Repeat both steps twice."));
  assert.ok(!t.some((x) => /iron it in/.test(x) && /Turbo/.test(x)), "no iron for a roto-wool wax");
  assert.deepEqual(howTo(t.find((x) => x.startsWith("Load the short-hair wool"))!).map((h) => h.term), ["Wool roto brush"]);

  // Without the brush: the usual way, and the brush named as missing.
  const without = plan(allTools);
  assert.ok(texts(without).some((x) => /iron it in/.test(x)));
  assert.ok(without.gaps.some((g) => g.text.startsWith("Roto brush, wool (short hair)")));
});

test("a nylon or horsehair roto brushes a liquid glide in place of the hand brush, never twice", () => {
  const texts = (box: Candidate[], tools: Set<string>) =>
    recommend(req({}), rules, box, [], [], tools).procedure.flatMap((s) => s.steps.map((x) => x.text));
  const liquid = wax("Liquid", "hydrocarbon", -10, 0, { form: "liquid" });
  const finish = (t: string[]) => t.filter((x) => x.startsWith("Finish with the roto brush")).length;

  // Rotos only: cork it in, then the rotos; no hand horsehair, no second roto finish.
  const rotos = texts([liquid], new Set([...allTools, "roto_brush:nylon", "roto_brush:horsehair"]));
  const brush = rotos.find((x) => x.includes("the roto brush (nylon then horsehair), 5–6 passes each"));
  assert.ok(brush, rotos.join("\n"));
  assert.ok(!rotos.includes("Cork it in, then brush with horsehair."), "the roto replaces the hand brush");
  assert.equal(finish(rotos), 0, "no roto finish on top");
  assert.ok(howTo(brush!).some((h) => h.term === "Roto brush"));

  // With a fleece: buff, then the roto and the wipe last; nothing after.
  const fleece = texts([liquid], new Set([...allTools, "roto_brush:nylon", "roto_brush:fleece"]));
  const wipe = fleece.find((x) => x.startsWith("Brush with the roto brush (nylon)") && x.endsWith("with fiberlene."));
  assert.ok(wipe, fleece.join("\n"));
  assert.ok(fleece.findIndex((x) => x.startsWith("Buff it in")) < fleece.indexOf(wipe!));
  assert.ok(!fleece.some((x) => x.startsWith("Polish with the nylon brush")));
  assert.equal(finish(fleece), 0);

  // An ironed wax still ends with the roto finish.
  const ironed = texts([wax("Hydro", "hydrocarbon", -10, 0)], new Set([...allTools, "roto_brush:nylon"]));
  assert.equal(finish(ironed), 1, ironed.join("\n"));
});

test("a long-hair wool roto or a roto fleece buffs a liquid glide; the long wool polishes after a roto-wool wax", () => {
  const texts = (box: Candidate[], tools: Set<string>) =>
    recommend(req({}), rules, box, [], [], tools).procedure.flatMap((s) => s.steps.map((x) => x.text));
  const liquid = wax("Liquid", "hydrocarbon", -10, 0, { form: "liquid" });

  // A liquid glide with a long-hair wool roto or a roto fleece: dry fully, buff, nylon brush and wipe.
  const withLong = texts([liquid], new Set([...allTools, "roto_brush:wool_long"]));
  const buff = withLong.find((x) => x.startsWith("Buff it in with the long-hair wool roto brush"));
  assert.ok(buff, withLong.join("\n"));
  assert.ok(withLong.some((x) => x.includes("with a felt applicator; let it dry completely, 10–20 minutes")));
  assert.ok(withLong.includes("Polish with the nylon brush, then wipe away the residue with fiberlene."));
  assert.ok(!withLong.some((x) => x === "Cork it in, then brush with horsehair."), "the buffing replaces cork and horsehair");
  assert.deepEqual(howTo(buff!).map((h) => h.term), ["Buffing a liquid glide", "Long-hair wool roto brush"]);
  const withFleece = texts([liquid], new Set([...allTools, "roto_brush:fleece"]));
  assert.ok(withFleece.some((x) => x.startsWith("Buff it in with the roto fleece")), withFleece.join("\n"));
  const withPolishing = texts([liquid], new Set([...allTools, "roto_brush:polishing"]));
  const polishBuff = withPolishing.find((x) => x.startsWith("Buff it in with the polishing roto brush"));
  assert.ok(polishBuff, withPolishing.join("\n"));
  assert.deepEqual(howTo(polishBuff!).map((h) => h.term), ["Buffing a liquid glide", "Polishing roto brush"]);
  assert.ok(texts([liquid], allTools).includes("Cork it in, then brush with horsehair."), "without either, as before");

  const turbo = wax("TS6 Turbo Blue", "hydrocarbon", -12, -4, { roto_wool: true });
  const both = texts([turbo], new Set([...allTools, "roto_brush:wool", "roto_brush:wool_long"]));
  assert.ok(both.indexOf("Repeat both steps twice.") < both.findIndex((x) => x.startsWith("Polish with the long-hair wool roto brush")));
  // Only the long-hair brush: it applies the wax too, and needs no second polish.
  const longOnly = texts([turbo], new Set([...allTools, "roto_brush:wool_long"]));
  assert.ok(longOnly.some((x) => x.startsWith("Load the long-hair wool roto brush")));
  assert.ok(!longOnly.some((x) => x.startsWith("Polish with the long-hair")));
});

test("Lasted in similar snow moves a wax up or down, half as much as a rating", async () => {
  const { durabilityBoost } = await import("./engine");
  const a = wax("A", "hydrocarbon", -10, -2);
  const row = (t: number, d: number | null) => ({ snow_temp_c: t, product_ids: [a.id], glide_rating: null, grip_rating: null, durability_rating: d });
  const good = durabilityBoost(a, -5, [row(-5, 5), row(-6, 4)]);
  assert.ok(Math.abs(good.boost - 0.075) < 1e-9);
  assert.equal(good.reason, "lasted 4.5/5 in similar snow (2×)");
  assert.ok(durabilityBoost(a, -5, [row(-5, 1)]).boost < 0);
  // Not in similar snow, not rated for Lasted, or no temperature: nothing.
  assert.equal(durabilityBoost(a, -5, [row(-12, 5)]).reason, null);
  assert.equal(durabilityBoost(a, -5, [row(-5, null)]).reason, null);
  assert.equal(durabilityBoost(a, null, [row(-5, 5)]).boost, 0);
});

test("kick feel in similar snow marks a grip wax down when it slipped or iced", async () => {
  const { kickBoost } = await import("./engine");
  const k = wax("Kick", "kick_hardwax", -6, -2);
  const row = (kick: "slipping" | "good" | "icing" | null) => ({ snow_temp_c: -4, product_ids: [k.id], glide_rating: null, grip_rating: null, kick_feel: kick });
  const slip = kickBoost(k, -4, [row("slipping"), row("slipping"), row("good")]);
  assert.ok(slip.boost < 0);
  assert.equal(slip.reason, "slipped 2 of 3 times in similar snow");
  assert.equal(kickBoost(k, -4, [row("icing")]).reason, "iced last time in similar snow");
  const held = kickBoost(k, -4, [row("good"), row("good")]);
  assert.ok(Math.abs(held.boost - 0.15) < 1e-9);
  assert.equal(held.reason, "good kick 2 of 2 times in similar snow");
  assert.equal(kickBoost(k, -4, [row(null)]).reason, null);
});

// Best match and close fit (the enhancement batch, item 3).

test("over the session's low to high, a wax covering only the warm end is a close fit with a reason", () => {
  const day = conds({ air_temp_c: -4, air_temp_min_c: -9, air_temp_max_c: -2 });
  const whole = airWax({ published_temp_min_c: -12, published_temp_max_c: -1 });
  const warmEnd = airWax({ published_temp_min_c: -6, published_temp_max_c: 0 });
  const a = scoreProduct(whole, "temperature", new Map([["hydrocarbon", 1]]), { ...req({}), conditions: day }, [])!;
  const b = scoreProduct(warmEnd, "temperature", new Map([["hydrocarbon", 1]]), { ...req({}), conditions: day }, [])!;
  assert.equal(a.coversDay, true);
  assert.equal(a.offNote, undefined);
  assert.equal(b.coversDay, false);
  assert.equal(b.inRange, true);
  assert.equal(b.offNote, "too warm for today's low of −9 °C");
  assert.ok(a.score > b.score);
});

test("with no low and high, a wax is judged on the one temperature as before", () => {
  const p = scoreProduct(airWax(), "temperature", new Map([["hydrocarbon", 1]]), { ...req({}), conditions: conds() }, [])!;
  assert.equal(p.coversDay, undefined);
  assert.equal(p.offNote, undefined);
});

test("a plan names its best match, or calls the pick a close fit and lists two more from the box", () => {
  const day = conds({ air_temp_c: -4, air_temp_min_c: -9, air_temp_max_c: -2 });
  const r1 = airWax({ name: "Warm end", published_temp_min_c: -6, published_temp_max_c: 0 });
  const r2 = airWax({ name: "Cold end", published_temp_min_c: -15, published_temp_max_c: -5 });
  const r3 = airWax({ name: "Narrow", published_temp_min_c: -5, published_temp_max_c: -3 });
  const temp = recommend({ ...req({}), conditions: day }, rules, [r1, r2, r3], [], [], allTools).layers.find((l) => l.role === "temperature")!;
  assert.equal(temp.bestMatch, false);
  assert.equal(temp.others?.length, 2);
  const all = airWax({ name: "All day", published_temp_min_c: -12, published_temp_max_c: -1 });
  const best = recommend({ ...req({}), conditions: day }, rules, [r1, all], [], [], allTools).layers.find((l) => l.role === "temperature")!;
  assert.equal(best.pick?.product.name, "All day");
  assert.equal(best.bestMatch, true);
});

test("a discontinued wax gives way to another with the same score", () => {
  const old = wax("Old", "hydrocarbon", -10, -3, { id: "a-first", discontinued: true });
  const current = wax("Current", "hydrocarbon", -10, -3, { id: "z-last" });
  const temp = recommend(req({}), rules, [old, current], [], [], allTools).layers.find((l) => l.role === "temperature")!;
  assert.equal(temp.pick?.product.name, "Current");
});

test("offText says which way a range misses", () => {
  assert.equal(offText({ temp_min_c: -6, temp_max_c: 0 }, -7, "today's low"), "a bit warm for today's low of −7 °C");
  assert.equal(offText({ temp_min_c: -15, temp_max_c: -5 }, -2, "today's high"), "too cold for today's high of −2 °C");
  assert.equal(offText({ temp_min_c: -15, temp_max_c: -5 }, -8, "today"), null);
});

test("in or out of the track: the technique says where today's skiing is", () => {
  const w = wax("Blue", "hydrocarbon", -10, -2);
  const out = [{ snow_temp_c: -5, product_ids: [w.id], glide_rating: null, grip_rating: null, glide_track: "out_of_track" as const }];
  const skate = trackBoost(w, "glide", "skate", -5, out);
  assert.ok(skate.boost > 0);
  assert.match(skate.reason!, /glided better out of the track \(last time\)/);
  assert.ok(trackBoost(w, "glide", "classic", -5, out).boost < 0);
  // Grip counts on classic only, and nothing is said with no answers or a tie.
  const grip = [{ snow_temp_c: -5, product_ids: [w.id], glide_rating: null, grip_rating: null, grip_track: "out_of_track" as const }];
  assert.ok(trackBoost(w, "grip", "classic", -5, grip).boost < 0);
  assert.equal(trackBoost(w, "grip", "skate", -5, grip).boost, 0);
  assert.deepEqual(trackBoost(w, "glide", "skate", -5, []), { boost: 0, reason: null });
  const tie = [...out, { ...out[0], glide_track: "in_track" as const }];
  assert.equal(trackBoost(w, "glide", "skate", -5, tie).boost, 0);
  // Snow more than 3 °C away does not count.
  assert.equal(trackBoost(w, "glide", "skate", 0, out).boost, 0);
});

test("a layer's note is the one written for its wax's category", () => {
  const notes = [{ category: "paste_glider", text: "Quick option without an iron" }];
  assert.equal(noteFor(notes, "hydrocarbon"), null);
  assert.equal(noteFor(notes, "paste_glider"), "Quick option without an iron");
});

test("a graphite base goes under the day's glide wax: always in a race plan, on dirty, icy, old or man-made snow in an everyday one", () => {
  const graphite = wax("FFT Graphite Glider", "hydrocarbon", null, null, { graphite_base: true, layer_roles: ["base"] });
  const violet = wax("Violet", "hydrocarbon", -8, -2);
  const box = [graphite, violet];
  const roles = (r: ReturnType<typeof recommend>) => r.layers.filter((l) => l.zone === "glide").map((l) => `${l.role}:${l.pick?.product.name ?? "-"}`);

  // Everyday, fine snow: one glide layer, and the graphite is never the day's wax.
  const plain = recommend(req({ snow: -5, type: "fine_grained" }), rules, box, [], [], allTools);
  assert.deepEqual(roles(plain), ["temperature:Violet"]);

  // Everyday, each trigger snow: graphite first, the day's wax on top, and the plan says why.
  for (const type of ["dirty", "icy", "transformed", "man_made"] as const) {
    const r = recommend(req({ snow: -5, type }), rules, box, [], [], allTools);
    assert.deepEqual(roles(r), ["base:FFT Graphite Glider", "temperature:Violet"], type);
    const base = r.layers.find((l) => l.role === "base")!;
    assert.match(base.note ?? "", /^Graphite base: iron it in first, then the day's glide wax on top\./);
    const steps = r.procedure.flatMap((s) => s.steps.map((x) => x.text));
    const first = steps.findIndex((x) => x.includes("FFT Graphite Glider"));
    const second = steps.findIndex((x) => x.includes("Violet"));
    assert.ok(first >= 0 && second > first, steps.join("\n"));
  }
  assert.match(recommend(req({ snow: -5, type: "transformed" }), rules, box, [], [], allTools).layers[0].note ?? "", /On old snow/);

  // Race: always, in place of a base/prep wax the rules would have picked.
  const prep = wax("Base prep", "base_prep", null, null);
  const race = recommend(req({ mode: "race", snow: -5, type: "fine_grained" }), rules, [...box, prep], [], [], allTools);
  assert.equal(race.layers.find((l) => l.role === "base")?.pick?.product.name, "FFT Graphite Glider");
  assert.match(race.layers.find((l) => l.role === "base")!.note ?? "", /to go under a race wax/);

  // No graphite in the box: nothing changes, and nothing is pressed to buy.
  const none = recommend(req({ snow: -5, type: "dirty" }), rules, [violet], [graphite], [], allTools);
  assert.deepEqual(roles(none), ["temperature:Violet"]);
});

test("a marked base made for cold snow is left out on a warmer day, and a black base that is not graphite is called a base wax", () => {
  const cold = wax("Original Black Glider", "hydrocarbon", -25, -7, { graphite_base: true, layer_roles: ["base"] });
  const ldr = wax("RACE LDR Black", "hydrocarbon", null, null, { graphite_base: true, layer_roles: ["base"] });
  const violet = wax("Violet", "hydrocarbon", -8, -2);
  const red = wax("Red", "hydrocarbon", -3, 1);
  const base = (r: ReturnType<typeof recommend>) => r.layers.find((l) => l.role === "base");

  // −10: inside the cold base's range, so it goes first.
  assert.equal(base(recommend(req({ snow: -10, type: "icy" }), rules, [cold, violet], [], [], allTools))?.pick?.product.name, "Original Black Glider");
  // −2: warmer than it is made for, so no base layer at all, and it is not the day's wax either.
  const warm = recommend(req({ snow: -2, type: "icy" }), rules, [cold, red], [], [], allTools);
  assert.equal(base(warm), undefined);
  assert.equal(warm.layers.find((l) => l.role === "temperature")?.pick?.product.name, "Red");

  // A molybdenum base: same layer, its own word.
  const moly = base(recommend(req({ snow: -5, type: "dirty" }), rules, [ldr, violet], [], [], allTools))!;
  assert.equal(moly.pick?.product.name, "RACE LDR Black");
  assert.match(moly.note ?? "", /^Base wax: iron it in first/);
});
