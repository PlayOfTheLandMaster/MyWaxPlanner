import { FluoroBadge } from "@/components/fluoro-badge";
import { MakerSteps } from "@/components/maker-steps";
import { isIroned } from "@/lib/catalogue/ironed";
import { Suspense } from "react";
import Link from "next/link";
import { settingsText } from "@/lib/recommend/settings";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { HUMIDITY_LABELS, SNOW_TYPE_LABELS } from "@/lib/catalogue/labels";
import { SKI_CATEGORIES, SKI_CATEGORY_LABELS, TECHNIQUE_LABELS } from "@/lib/skis/input";
import { MODE_LABELS } from "@/lib/history/vocab";
import { fold, foldHead, panel } from "@/components/fold";
import { headlines } from "@/lib/recommend/headline";
import { tinForRange } from "@/lib/weather/tin";
import { TIN_BG } from "@/components/weather-fold";
import { buildRecommendation, draftConditions, loadConditions, loadSkis, type PlanChoice } from "@/lib/recommend/load";
import { decodeDraft } from "@/lib/plan/draft";
import { CATEGORY_TEXT, ROLE_TEXT, TEMP_CRITICAL, type Conditions, type Pick, type Recommendation } from "@/lib/recommend/engine";
import { matchedOnText, shortfallText } from "@/lib/recommend/explain";
import { conditionAdvice } from "@/lib/recommend/advice";
import { lastChoice, type LastSession } from "@/lib/plan/last";
import { loadWaxBoxes } from "@/lib/wax-box/boxes";
import { LocalTime } from "@/components/local-time";
import { logPlan, savePlan } from "./actions";
import { LogUsedForm, type LogRow } from "./log-used";
import { SavePlanButton } from "./save-plan";
import { SkiFields } from "./ski-fields";
import { SkierBanner } from "@/components/skier-banner";
import { loadSkierContext } from "@/lib/skiers/current";
import { isExpert } from "@/lib/profile/style";
import { StepHow } from "@/components/session/step-how";
import { pageMain } from "@/components/ui";

export const metadata: Metadata = { title: "Plan · My Wax Planner" };

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? undefined;
const deg = (n: number | null) => (n === null ? "–" : `${n > 0 ? "+" : ""}${n}`.replace("-", "−") + " °C");

const FAMILIES: [string, string][] = [
  ["any", "Let the app choose"],
  ["hydrocarbon", "Hydrocarbon (conventional)"],
  ["synthetic", "Fluoro-free performance"],
  ["liquid_glider", "Liquid"],
  ["paste_glider", "Paste"],
  ["powder", "Powder"],
  // Recreational only: race plans never use a fluoro wax (20261252000000).
  ["fluorocarbon", "Fluorocarbon (not for racing)"],
];

export default function PlanStepTwo({ params, searchParams }: PageProps<"/plan/[id]">) {
  return (
    <main className={pageMain}>
      <Suspense fallback={<p className="text-muted">Loading…</p>}>
        <Step params={params} searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function Step({
  params,
  searchParams,
}: {
  params: PageProps<"/plan/[id]">["params"];
  searchParams: PageProps<"/plan/[id]">["searchParams"];
}) {
  const { id } = await params;
  const p = await searchParams;
  const supabase = await createClient();
  // "draft": conditions not saved yet, carried in the address (?c=) until
  // "Use this plan". Any other id is a plan saved before drafts existed.
  const draft = id === "draft" ? decodeDraft(one(p.c)) : null;
  const [c, skis, who, boxes] = await Promise.all([
    id === "draft" ? (draft ? draftConditions(supabase, draft) : Promise.resolve(null)) : loadConditions(supabase, id),
    loadSkis(supabase),
    loadSkierContext(),
    loadWaxBoxes(supabase),
  ]);
  // A named wax box, or All my waxes (none in the address, or one deleted since): read below, after the last session's choices.
  const skiers = who.skiers;
  if (!c) notFound();

  // Filled in from the last session for this skier (the owner's choice 1 B,
  // 13 December 2026, reversing "nothing pre-filled"): when the screen opens
  // with nothing chosen, the last session's mode, glide wax type and box
  // arrive chosen, so RECOMMEND is one tap. Each can still be changed. A
  // failed read only leaves the choices empty, as before.
  const untouched = !one(p.ski) && !one(p.technique) && !one(p.mode) && !one(p.family) && !one(p.box) && !one(p.go);
  const firstOwner = one(p.owner);
  const lastOwner = firstOwner === "other" || firstOwner === "me" || skiers.some((k) => k.id === firstOwner) ? (firstOwner as string) : who.key;
  let same: ReturnType<typeof lastChoice> = null;
  if (untouched && lastOwner !== "other") {
    let q = supabase
      .from("wax_sessions")
      .select("technique, mode, recommendation:recommendations (family, wax_box_id)")
      .order("occurred_at", { ascending: false })
      .limit(1);
    q = lastOwner === "me" ? q.is("skier_id", null) : q.eq("skier_id", lastOwner);
    const { data } = await q.maybeSingle();
    const row = data as unknown as
      | (Omit<LastSession, "family" | "box_id"> & { recommendation: { family: string | null; wax_box_id: string | null } | null })
      | null;
    same = lastChoice(
      row ? { ...row, family: row.recommendation?.family ?? null, box_id: row.recommendation?.wax_box_id ?? null } : null,
      lastOwner,
      skis,
      FAMILIES,
      boxes,
    );
  }
  // A last session from before the glide wax type was kept has none: "Let the
  // app choose" stands in, so RECOMMEND is still one tap.
  const e: Record<string, string | string[] | undefined> = same ? { family: "any", ...p, ...Object.fromEntries(same.params) } : p;
  const box = boxes.find((b) => b.id === one(e.box)) ?? null;

  const ski = skis.find((k) => k.id === one(e.ski)) ?? null;
  // Whose skis: the pair's owner, else the pull-down, else the skier picked on Today.
  const ownerParam = one(e.owner);
  const owner = ski
    ? (ski.skier_id ?? "me")
    : ownerParam === "other" || ownerParam === "me" || skiers.some((k) => k.id === ownerParam)
      ? (ownerParam as string)
      : who.key;
  const ownerName = owner === "me" ? who.me : owner === "other" ? "another skier" : (skiers.find((k) => k.id === owner)?.name ?? null);
  const technique = ski?.technique ?? (one(e.technique) === "classic" ? "classic" : one(e.technique) === "skate" ? "skate" : null);
  const gripParam = one(e.grip);
  const gripType = ski ? ski.category : (SKI_CATEGORIES as readonly string[]).includes(gripParam ?? "") ? (gripParam as PlanChoice["gripType"]) : null;
  // Chosen on the screen, or filled in from last time (above).
  const modeParam = one(e.mode) === "race" ? "race" : one(e.mode) === "recreational" ? "recreational" : null;
  const familyParam = FAMILIES.some(([k]) => k === one(e.family)) ? (one(e.family) as string) : null;
  // Used only once ready, when both were chosen.
  const mode = modeParam ?? "recreational";
  const family = familyParam ?? "any";
  // The button waits for every choice; this is the second line, for a submit that skips it.
  const pairsFor = skis.filter((k) => (owner === "me" ? k.skier_id === null : k.skier_id === owner));
  const ready =
    technique !== null &&
    modeParam !== null &&
    familyParam !== null &&
    (ski !== null || (owner === "other" || pairsFor.length === 0)) &&
    (technique !== "classic" || gripType !== null);
  const go = one(p.go) === "1" && ready;
  // The fields keep what they were first drawn with, so a new skier draws them
  // afresh: their skis, last wax type and box (the owner's report, 22 December 2026).
  const fieldsKey = `${who.key}|${owner}`;

  const built = go
    ? await buildRecommendation(supabase, c, { technique: technique!, gripType: technique === "classic" ? (gripType ?? "waxable") : null, mode, family, ski, box })
    : null;

  // "Log what I used" (the UX plan, 3.2): each layer the session would get,
  // with the box's waxes that suit it, the plan's own first.
  let logRows: LogRow[] | null = null;
  if (built && one(p.log) === "1") {
    const { data: rows, error: boxError } = await supabase
      .from("user_products")
      .select("id, product:products!inner (name, category, brand:brands!inner (name))");
    if (boxError) throw new Error(`Could not read your wax box: ${boxError.message}`);
    const owned = (rows ?? []) as unknown as { id: string; product: { name: string; category: string; brand: { name: string } } }[];
    const name = (r: (typeof owned)[number]) => `${r.product.brand.name} ${r.product.name}`;
    logRows = built.result.layers
      .filter((l) => l.role !== "cleaning")
      .map((l) => {
        const suggested = l.pick?.product.user_product_id ?? "";
        const fits = owned.filter((r) => l.categories.includes(r.product.category)).sort((a, b) => name(a).localeCompare(name(b)));
        const first = fits.filter((r) => r.id === suggested);
        return {
          role: l.role,
          label: ROLE_TEXT[l.role] ?? l.role,
          zone: l.zone,
          suggested,
          options: [...first, ...fits.filter((r) => r.id !== suggested)].map((r) => ({ id: r.id, name: name(r) })),
        };
      });
  }

  return (
    <>
      <div>
        <Link href={c.venue_id ? `/plan/start?venue=${c.venue_id}&edit=1` : "/plan/start?edit=1"} className="inline-flex min-h-11 items-center text-sm text-link underline">
          ← Change conditions
        </Link>
        {/* The same heading as the conditions screen, and no "Step 2 of 2": Today's
            buttons skip step 1, so the count named a step nobody saw (the UX audit, M7). */}
        <h1 className="text-2xl font-bold">{isExpert(who.style) ? "Plan a wax session" : "Plan a guided wax session"}</h1>
        <p className="text-sm text-muted">Choose your skis, then RECOMMEND.</p>
      </div>
      {/* Picking a skier here opens this screen afresh for them: with the last
          choices left in the address, it went on showing the previous skier's. */}
      <SkierBanner override={ownerName} returnTo={`/plan/${id}${draft ? `?c=${encodeURIComponent(one(p.c) ?? "")}` : ""}`} />

      <section className="rounded-xl border border-line bg-surface p-4 text-sm" aria-label="Conditions">
        <p className="font-semibold">
          {c.venue?.name ?? "Conditions"} · <LocalTime iso={c.observed_at} />
        </p>
        <p>
          Snow {deg(c.snow_temp_c)}
          {c.snow_temp_estimated ? " (estimate)" : ""} · air {deg(c.air_temp_c)} · {c.air_rh_pct ?? "–"} % humidity
        </p>
        <p className="text-muted">
          {[
            c.snow_type ? SNOW_TYPE_LABELS[c.snow_type] : null,
            c.snow_humidity_band ? `${HUMIDITY_LABELS[c.snow_humidity_band].toLowerCase()} snow` : null,
            c.new_snow_cm ? `${c.new_snow_cm} cm new` : null,
          ]
            .filter(Boolean)
            .join(" · ")}
        </p>
      </section>

      {built ? (
        // After RECOMMEND the choices fold into one line, so the waxes come
        // straight under the conditions (the owner's call); Change reopens them.
        <details className={`group ${fold}`}>
          <summary className={foldHead}>
            <span className="min-w-0 flex-1 truncate text-sm">
              {[
                ski ? ski.name : TECHNIQUE_LABELS[built.req.technique],
                ski ? TECHNIQUE_LABELS[ski.technique] : built.req.gripType ? SKI_CATEGORY_LABELS[built.req.gripType] : null,
                MODE_LABELS[mode],
                `glide wax: ${(FAMILIES.find(([k]) => k === family)?.[1] ?? "").toLowerCase()}`,
                box ? box.name : null,
              ]
                .filter(Boolean)
                .join(" · ")}
            </span>
            <span className="shrink-0 text-sm text-link underline group-open:hidden">Change</span>
            <span className="hidden shrink-0 text-sm text-link underline group-open:inline">Close</span>
          </summary>
          <form method="get" className="flex flex-col gap-4 p-4">
            <input type="hidden" name="go" value="1" />
            {draft && <input type="hidden" name="c" value={one(p.c)} />}
            <SkiFields
              key={fieldsKey}
              skis={skis}
              skiers={skiers.map((k) => ({ id: k.id, name: k.name }))}
              me={who.me}
              initialSki={ski?.id ?? ""}
              initialOwner={owner}
              initialTechnique={technique}
              initialGrip={gripType ?? ""}
              initialMode={modeParam ?? ""}
              initialFamily={familyParam ?? ""}
              families={FAMILIES}
              boxes={boxes}
              initialBox={box?.id ?? ""}
            />
            {one(p.go) === "1" && !ready && <p className="text-sm text-danger">Choose everything above, then RECOMMEND.</p>}
          </form>
        </details>
      ) : (
        <div className={fold}>
        {same && (
          <p className="mx-4 mt-4 text-sm text-muted">
            Filled in from last time: <span className="font-medium text-ink">{same.label}</span>. {pairsFor.length > 0 ? "Select the skis" : "Change anything"}, then RECOMMEND.
          </p>
        )}
        <form method="get" className="flex flex-col gap-4 p-4">
          <input type="hidden" name="go" value="1" />
          {draft && <input type="hidden" name="c" value={one(p.c)} />}
          <SkiFields
            key={fieldsKey}
            skis={skis}
            skiers={skiers.map((k) => ({ id: k.id, name: k.name }))}
            me={who.me}
            initialSki={ski?.id ?? ""}
            initialOwner={owner}
            initialTechnique={technique}
            initialGrip={gripType ?? ""}
            initialMode={modeParam ?? ""}
            initialFamily={familyParam ?? ""}
            families={FAMILIES}
            boxes={boxes}
            initialBox={box?.id ?? ""}
          />
          {one(p.go) === "1" && !ready && <p className="text-sm text-danger">Choose everything above, then RECOMMEND.</p>}
        </form>
        </div>
      )}

      {built && logRows && (
        <LogUsedForm
          rows={logRows}
          back={`/plan/${id}?${new URLSearchParams(Object.entries(p).flatMap(([k, v]) => (k === "log" || v === undefined ? [] : [[k, String(Array.isArray(v) ? v[0] : v)]]))).toString()}`}
          save={logPlan.bind(null, draft ? { draft: one(p.c) ?? "" } : { id: c.id }, {
            technique: built.req.technique,
            gripType: built.req.gripType,
            mode,
            family,
            skiId: ski?.id ?? null,
            owner,
            boxId: box?.id ?? null,
          })}
        />
      )}
      {built && !logRows && (
        <>
          <RecommendationView r={built.result} conditions={built.req.conditions} advice={conditionAdvice({ technique: built.req.technique, gripType: built.req.gripType, air_temp_c: c.air_temp_c, track: c.track, sky: c.sky })} catalogueSize={built.catalogueSize} settings={settingsText(built.settings)} mode={mode} expert={isExpert(who.style)} />
          <SavePlanButton
            logHref={`/plan/${id}?${new URLSearchParams([...Object.entries(p).flatMap(([k, v]) => (v === undefined ? [] : [[k, String(Array.isArray(v) ? v[0] : v)] as [string, string]])), ["log", "1"]]).toString()}`}
            save={savePlan.bind(null, draft ? { draft: one(p.c) ?? "" } : { id: c.id }, {
              technique: built.req.technique,
              gripType: built.req.gripType,
              mode,
              family,
              skiId: ski?.id ?? null,
              owner,
              boxId: box?.id ?? null,
            })}
          />
        </>
      )}
    </>
  );
}

/**
 * The answer first (the UX plan, 3.1): the glide wax and, on classic, the
 * grip wax, large, with their tin colour and one line on why. The reasons and
 * the other waxes from the box fold under each; the full plan follows.
 */
function Answer({ layers }: { layers: Recommendation["layers"] }) {
  const lead = headlines(layers);
  if (lead.length === 0) return null;
  return (
    <div className={panel}>
      {lead.map(({ zone, layer, pick }) => {
        const tin = tinForRange(pick.product);
        const why = pick.offNote ? pick.offNote[0].toUpperCase() + pick.offNote.slice(1) : pick.reasons[0];
        const others = layer.others ?? [];
        return (
          <div key={zone} className="flex flex-col gap-1 px-4 pt-3 pb-1">
            <p className="text-sm font-semibold text-muted">{zone === "glide" ? "Glide" : "Grip"} · from your box</p>
            <p className="flex items-center gap-3">
              <span aria-hidden className={`size-5 shrink-0 rounded-full ${tin ? TIN_BG[tin] : "bg-line"}`} />
              <span className="font-display text-2xl font-bold leading-tight">
                {pick.product.brand.name} {pick.product.name}
              </span>
            </p>
            {why && <p className="text-sm">{why[0].toUpperCase() + why.slice(1)}</p>}
            <details className="group">
              <summary className="flex min-h-11 cursor-pointer list-none items-center text-sm text-link underline [&::-webkit-details-marker]:hidden">
                <span className="group-open:hidden">Why this wax{others.length > 0 ? ", and other choices" : ""}</span>
                <span className="hidden group-open:inline">Close</span>
              </summary>
              <div className="flex flex-col gap-3 pb-3">
                <PickLine pick={pick} owned label={TEMP_CRITICAL.includes(layer.role) ? ((layer.bestMatch ?? layer.boxFits) ? "Best match" : "Close fit") : undefined} />
                {others.length > 0 && (
                  <>
                    <p className="text-sm font-semibold">Other choices from your box</p>
                    <ul className="flex flex-col gap-2">
                      {others.map((o) => (
                        <li key={o.product.id}>
                          <PickLine pick={o} owned label={covers(o) ? "Also fits" : "Close fit"} />
                        </li>
                      ))}
                    </ul>
                  </>
                )}
              </div>
            </details>
          </div>
        );
      })}
    </div>
  );
}

const FIT_TEXT = { great: "Great fit", good: "Good fit", workable: "Workable" } as const;

/** A box wax on a layer chosen by temperature: Best match when it covers today (the whole day where known), else Close fit. */
const covers = (pick: Pick) => pick.inRange === true && pick.coversDay !== false;

function PickLine({ pick, owned, label }: { pick: Pick; owned: boolean; label?: "Best match" | "Close fit" | "Also fits" }) {
  const p = pick.product;
  return (
    <div className="flex flex-col gap-0.5">
      <p className="font-medium">
        {p.brand.name} {p.name}
        {label ? (
          <span className={`ml-2 rounded-full px-2 py-0.5 text-xs ${label === "Best match" ? "bg-accent text-on-accent" : "bg-tile"}`}>{label}</span>
        ) : (
          <span className={`ml-2 rounded-full px-2 py-0.5 text-xs ${pick.fit === "great" ? "bg-accent text-on-accent" : "bg-tile"}`}>{FIT_TEXT[pick.fit]}</span>
        )}
        <FluoroBadge status={p.fluoro_status} />
      </p>
      {/* The one line on where it falls short today (the enhancement batch, item 3). */}
      {pick.offNote && <p className="text-sm">{pick.offNote[0].toUpperCase() + pick.offNote.slice(1)}.</p>}
      {owned && p.discontinued && <p className="text-sm text-muted">Discontinued — use sparingly</p>}
      {pick.reasons.length > 0 && <p className="text-sm text-muted">{pick.reasons.join(" · ")}</p>}
      {/* The skier's own figure where the maker gives none (applySnowRanges), else the maker's. */}
      {isIroned(p.category, p.form) && p.iron_temp_c !== null && <p className="text-sm text-muted">Iron at {p.iron_temp_c} °C</p>}
      <MakerSteps steps={p.maker_steps} />
      {/* No price for a wax not in the box: the catalogue's prices are from
          one shop, in one currency (mostly US dollars), and would mislead. */}
      {!owned && p.buy_url && (
        <p className="text-sm">
          <a href={p.buy_url} target="_blank" rel="noopener noreferrer" className="text-link underline">
            Where to buy
          </a>
        </p>
      )}
    </div>
  );
}

function RecommendationView({
  r,
  conditions,
  advice,
  catalogueSize,
  settings,
  mode,
  expert,
}: {
  r: Recommendation;
  /** The suggestion settings in force that are not the default, in words (item 5). */
  settings: string[];
  /** Track and sky advice (the owner's call: lines only, never a change of pick). */
  advice: string[];
  conditions: Conditions;
  catalogueSize: number;
  mode: string;
  expert: boolean;
}) {
  const matchedOn = matchedOnText(conditions, r.layers);
  return (
    <section aria-labelledby="rec" className="flex flex-col gap-4">
      <h2 id="rec" className="text-xl font-bold">
        Recommended
      </h2>
      <Answer layers={r.layers} />
      {/* Which temperature the waxes were matched on, and why (the workflow review): air unless the snow was measured. */}
      {matchedOn && <p className="-mt-2 text-sm">{matchedOn}</p>}
      {/* Said, so a wax left out by a setting is not a mystery; changed on Account. */}
      {settings.length > 0 && (
        <p className="-mt-2 text-sm text-muted">
          Your settings: {settings.join(" · ")}.{" "}
          <Link href="/account/preferences" className="inline-flex min-h-11 items-center text-link underline">
            Change
          </Link>
        </p>
      )}
      {advice.map((a) => (
        <p key={a} role="note" className="rounded-lg border border-accent bg-tile p-3 text-sm">
          {a}
        </p>
      ))}
      {r.warnings.map((w) => (
        <p key={w} role="note" className="rounded-lg border border-line bg-tile p-3 text-sm">
          {w}
        </p>
      ))}

      {(["glide", "grip"] as const).map((zone) => {
        const layers = r.layers.filter((l) => l.zone === zone);
        if (!layers.length) return null;
        return (
          <div key={zone} className="flex flex-col gap-2">
            <h3 className="font-semibold">{zone === "glide" ? "Other glide recommendations" : "Other grip recommendations"}</h3>
            <ol className="flex flex-col gap-2">
              {layers.map((l) => (
                <li key={l.role} className="flex flex-col gap-2 rounded-xl border border-line bg-surface p-3">
                  <p className="text-xs font-semibold uppercase tracking-wide text-muted">{ROLE_TEXT[l.role] ?? l.role}</p>
                  {l.pick ? (
                    <>
                      <p className="text-xs text-muted">From your box</p>
                      {TEMP_CRITICAL.includes(l.role) ? (
                        <PickLine pick={l.pick} owned label={(l.bestMatch ?? l.boxFits) ? "Best match" : "Close fit"} />
                      ) : (
                        <PickLine pick={l.pick} owned />
                      )}
                      {/* The next two from the box, for a layer chosen by temperature (saved plans from before have none). */}
                      {(l.others ?? []).length > 0 && (
                        <ul className="flex flex-col gap-2 border-t border-line pt-2">
                          {(l.others ?? []).map((o) => (
                            <li key={o.product.id}>
                              <PickLine pick={o} owned label={covers(o) ? "Also fits" : "Close fit"} />
                            </li>
                          ))}
                        </ul>
                      )}
                    </>
                  ) : shortfallText(l) ? null : (
                    <p className="text-sm">
                      Nothing suitable in your box — you need {l.categories.map((k) => CATEGORY_TEXT[k] ?? k).join(" or ")}.
                    </p>
                  )}
                  {shortfallText(l) ? (
                    // Nothing in the box covers today: the shared waxes that do, open, not folded away.
                    <div className="flex flex-col gap-3 rounded-lg border border-accent bg-tile p-3">
                      <p className="text-sm font-semibold">{shortfallText(l)}</p>
                      <ul className="flex flex-col gap-3">
                        {l.market.map((m) => (
                          <li key={m.product.id} className="flex flex-col gap-1">
                            <PickLine pick={m} owned={false} />
                            <p className="text-sm">
                              Not in your box.{" "}
                              <Link
                                href={`/wax-box/add?q=${encodeURIComponent(`${m.product.brand.name} ${m.product.name}`)}`}
                                className="text-link underline"
                              >
                                Have it? Add it to your box
                              </Link>
                            </p>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ) : l.market.length > 0 && (
                    <details className="rounded-lg bg-tile p-2">
                      <summary className="flex min-h-11 cursor-pointer items-center text-sm font-medium">
                        {l.pick ? "Some other options to purchase" : "Options to buy"} ({l.market.length})
                      </summary>
                      <ul className="flex flex-col gap-3 p-1">
                        {l.market.map((m) => (
                          <li key={m.product.id}>
                            <PickLine pick={m} owned={false} />
                          </li>
                        ))}
                      </ul>
                    </details>
                  )}
                  {l.note && <p className="text-xs text-muted">{l.note}</p>}
                </li>
              ))}
            </ol>
          </div>
        );
      })}

      {r.carry.length > 0 && (
        <div className="rounded-xl border border-line bg-surface p-3 text-sm">
          <p className="font-semibold">Take along</p>
          <ul>
            {r.carry.map((c) => (
              <li key={c.product.id}>
                {c.product.brand.name} {c.product.name} — {c.reasons[0]}
              </li>
            ))}
          </ul>
        </div>
      )}

      {r.procedure.map((section) => (
        // Folded by default: the picks above are what a plan is read for; the steps come with "Start waxing".
        <details key={section.title} className="rounded-xl border border-line bg-surface">
          <summary className="flex min-h-11 cursor-pointer items-center px-4 font-semibold">
            How to do it: {section.title.toLowerCase()}
            <span className="ml-auto pl-2 text-sm font-normal text-muted">
              {section.steps.length} {section.steps.length === 1 ? "step" : "steps"}
            </span>
          </summary>
          <ol className="flex list-decimal flex-col gap-2 px-4 pb-4 pl-9 text-sm">
            {section.steps.map((s, i) => (
              <li key={i}>
                {s.text}
                {/* Explained for a guided waxer from the start; folded for an expert. */}
                <StepHow text={s.text} defaultOpen={!expert} />
              </li>
            ))}
          </ol>
        </details>
      ))}

      {r.gaps.length > 0 && (
        <div className="rounded-xl border border-line bg-surface p-3 text-sm">
          <p className="font-semibold">Missing from your box</p>
          <ul className="list-disc pl-5">
            {r.gaps.map((g) => (
              <li key={g.text}>{g.text}</li>
            ))}
          </ul>
        </div>
      )}
      {catalogueSize === 0 && (
        <p className="text-xs text-muted">The shared wax catalogue is empty for now, so there are no buying suggestions yet.</p>
      )}
      <p className="text-xs text-muted">
        A starting point worked out from the conditions and your own history, not a guarantee.
        {mode === "race" ? " For a race, test on the snow before the start; only fluoro-free waxes are used." : ""}
      </p>
    </section>
  );
}
