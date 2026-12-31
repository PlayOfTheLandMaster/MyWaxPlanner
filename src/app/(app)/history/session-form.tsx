"use client";

import { AddLayerWax } from "./add-layer-wax";
import { SnowTypeField } from "@/components/snow-type-field";
import { AddSkiInline } from "@/components/add-ski-inline";
import { skisLabel } from "@/lib/skiers/possessive";
import { ironForWax, methodForWax } from "@/lib/history/iron";
import { PaceField, StravaLinkField } from "@/components/session/strava-fields";
import { draftFields, draftKey, freeDraftName, hasWax, readDraft, shopDrafts, unfinishedDrafts, withoutEmptyExtras, worthRestoring, type Draft, type UnfinishedDraft } from "@/lib/history/draft";
import { UnfinishedJobs } from "./unfinished-jobs";
import { startTransition, useActionState, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { BackLink } from "@/components/nav-trail";
import { panel } from "@/components/fold";
import { TIN_BG } from "@/components/weather-fold";
import { useIsClient } from "@/components/use-is-client";
import type { SessionFormState } from "./actions";
import type { FormOptions, WaxOption } from "@/lib/history/load";
import { HUMIDITY_LABELS, LAYER_ROLE_LABELS } from "@/lib/catalogue/labels";
import { HUMIDITY_BANDS, type SnowType } from "@/lib/catalogue/vocab";
import { SKI_CATEGORY_LABELS, TECHNIQUES, TECHNIQUE_LABELS, type Technique } from "@/lib/skis/input";
import { showSkiCode } from "@/lib/skis/code";
import { temp } from "@/lib/history/share";
import {
  KICK_FEELS,
  KICK_FEEL_LABELS,
  METHODS,
  METHOD_LABELS,
  MODES,
  MODE_LABELS,
  RATING_WORDS,
  SKIES,
  SKY_LABELS,
  TRACKS,
  DEBRIS,
  DEBRIS_LABELS,
  TRACK_LABELS,
  ZONE_LABELS,
  ZONE_ROLES,
  type Zone,
} from "@/lib/history/vocab";
import { btnSecondary, stickyBar } from "@/components/ui";
import { suggestForLayer } from "./shop-actions";
import { UseAnyway } from "@/components/shop/use-anyway";
import { TechRows } from "@/components/shop/tech-ask";
import type { LayerSuggestion } from "@/lib/shop/wax-job";
import { layersFor } from "@/lib/shop/day-wax";
import { repeatDayWax, type DayWaxState } from "../day-wax-actions";

/** As many pairs as fit as buttons, for a shop's customer. */
const SKI_BUTTONS = 4;
const addLayer = "min-h-11 rounded-lg border border-dashed border-accent bg-surface px-3 text-sm font-semibold text-link active:bg-tile";
const field = "min-h-11 w-full rounded-lg border border-line bg-surface px-3 text-base";
const label = "flex flex-col gap-1 text-sm font-medium";
const section = "flex flex-col gap-4 rounded-xl border border-line bg-surface p-4";
// A picked answer is filled with the accent, as on the rating card (the owner's chosen drawing, 10 December 2026).
const choice =
  "flex min-h-12 items-center justify-center rounded-lg border border-line bg-surface px-2 text-sm font-semibold active:bg-tile has-[:checked]:border-accent has-[:checked]:bg-accent has-[:checked]:text-on-accent";
// A section's heading sits above its panel, not inside it.
const heading = "text-xl font-semibold";
// A fold inside a panel: no frame of its own.
const panelFold = "group flex flex-col gap-4 px-4 [&:not([open])]:gap-0";
const panelFoldHead = "flex min-h-16 cursor-pointer list-none items-center gap-2 py-2 active:bg-tile";

/** Finish steps offered as quick taps; anything else goes in the finish notes. */
const FINISH_TAGS = [
  "Brass/steel brush",
  "Nylon brush",
  "Horsehair brush",
  "Roto nylon",
  "Roto horsehair",
  "Roto cork",
  "Fibertex",
  "Polishing brush",
  "Rills",
];

const SNOWBALL: Record<string, string> = {
  dry: "Falls apart (dry, 0–25 %)",
  mid: "Loose ball (mid, 20–35 %)",
  wet: "Packs into a wet ball (wet, 30–100 %)",
};

export type LayerDraft = {
  key: number;
  zone: Zone;
  layer_role: string;
  user_product_id: string;
  custom_product: string;
  method: string;
  iron_temp_c: string;
  passes: string;
  scrape_brush_steps: string;
  /** Filled in from a shop's Today's wax, and not changed since. */
  day?: boolean;
};

export type SessionInitial = {
  occurred_at: string; // ISO
  status: string;
  technique: Technique | "";
  ski_id: string | null;
  mode: string;
  venue_id: string | null;
  event_name: string | null;
  event_distance_km: number | null;
  event_result: string | null;
  finish_notes: string | null;
  finish_tags: string[];
  glide_rating: number | null;
  grip_rating: number | null;
  durability_rating: number | null;
  durability_km: number | null;
  durability_hours: number | null;
  kick_feel: string | null;
  notes: string | null;
  /** The Strava link and Strava's pace (s/km); saved beside save_wax_session(), which knows neither. */
  strava_url?: string | null;
  pace_s_per_km?: number | null;
  actual: Record<string, string | number | boolean | null> | null;
  layers: Omit<LayerDraft, "key">[];
};

const s = (v: unknown) => (v === null || v === undefined ? "" : String(v));

/** An ISO moment as the value of a datetime-local field, in this browser's time zone. */
function toLocalInput(iso: string): string {
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

let nextKey = 1;
const blankLayer = (zone: Zone, role = ""): LayerDraft => ({
  key: nextKey++,
  zone,
  layer_role: role,
  user_product_id: "",
  custom_product: "",
  method: zone === "glide" ? "iron" : "cork",
  iron_temp_c: "",
  passes: "",
  scrape_brush_steps: "",
});

/** A new job's layers from Today's wax; with none, one glide layer to fill in. */
const dayStart = (day: Omit<LayerDraft, "key">[]): LayerDraft[] => [...(day.some((l) => l.zone === "glide") ? [] : [blankLayer("glide", "temperature")]), ...day.map((l) => ({ ...l, key: nextKey++ }))];

/** What the draft keeps of the form's own state (the rest are plain named fields). */
type DraftState = {
  technique: Technique | "";
  skiId: string;
  mode: string;
  venue: string;
  tags: string[];
  when: string | null;
  layers: Omit<LayerDraft, "key">[];
  addedWaxes: WaxOption[];
  addedSkis: FormOptions["skis"];
};
// Fields the form's state already holds, or that are not the person's typing.
// (ski_owner is always filled in, so keeping it made a stray tap a started job.)
const STATE_FIELDS = ["tz_offset", "ski_owner", "status", "technique", "ski_id", "mode", "venue_id", "occurred_at", "layers", "finish_tags"];

type SessionFormProps = Parameters<typeof SessionFormInner>[0];

/**
 * The wax job form, with its unsaved draft (lib/history/draft.ts): read from
 * the browser once, after the page has drawn, and the form drawn again from
 * it when there is one. Leaving for another tab used to lose everything.
 */
export function SessionForm(props: Omit<SessionFormProps, "draft" | "draftReady">) {
  // One form per draft name, which names the skier: picking another skier draws
  // a new form (theirs, with their own draft). It kept the previous skier's
  // skis and waxes, and could have saved them as the new skier's draft.
  if (props.skiOwner && props.draftName?.startsWith(shopDrafts(props.skiOwner))) return <ShopForm key={props.draftName} {...props} customer={props.skiOwner} name={props.draftName} />;
  return <DraftedForm key={props.draftName ?? "none"} {...props} />;
}

/** A shop's new wax job: one begun for this customer today is offered, never put back unasked (UnfinishedJobs). */
function ShopForm({ customer, name, ...props }: Omit<SessionFormProps, "draft" | "draftReady"> & { customer: string; name: string }) {
  const [jobs, setJobs] = useState<UnfinishedDraft[] | null>(null);
  const [open, setOpen] = useState<{ name: string; draft: Draft | null } | null>(null);
  useEffect(() => {
    let found: UnfinishedDraft[] = [];
    try {
      found = unfinishedDrafts(Object.keys(localStorage).map((k) => [k, localStorage.getItem(k)]), shopDrafts(customer), localDay());
    } catch {
      // No storage (a private window): the form simply starts empty.
    }
    // Browser storage can only be read after hydration, so this one read sets state here.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setJobs(found);
  }, [customer]);
  if (jobs === null) return <SessionFormInner key="reading" {...props} draftName={name} draft={null} draftReady={false} />;
  if (jobs.length === 0 || open) {
    const at = open ?? { name, draft: null };
    // Another pair is not one already under way, so none of those is chosen to begin with.
    const busy = open && !open.draft ? jobs.map((j) => (j.draft.state as Partial<DraftState>).skiId ?? "") : [];
    const { initial } = props;
    const fresh = initial?.ski_id && busy.includes(initial.ski_id) ? { ...initial, ski_id: null, technique: initial.layers.length > 0 ? initial.technique : ("" as const) } : initial;
    return <SessionFormInner key={at.name} {...props} initial={fresh} busySkis={busy} draftName={at.name} draft={at.draft} draftReady />;
  }
  return (
    <UnfinishedJobs
      jobs={jobs}
      options={props.options}
      who={props.skiOwnerName ?? "this customer"}
      onCarryOn={setOpen}
      onNew={() => setOpen({ name: freeDraftName(name, jobs.map((j) => j.name)), draft: null })}
      onDelete={(job) => {
        localStorage.removeItem(draftKey(job.name));
        setJobs(jobs.filter((j) => j !== job));
      }}
    />
  );
}

function DraftedForm(props: Omit<SessionFormProps, "draft" | "draftReady">) {
  const { draftName } = props;
  const [draft, setDraft] = useState<Draft | null | undefined>(undefined);
  useEffect(() => {
    let d: Draft | null = null;
    if (draftName) {
      try {
        d = readDraft(localStorage.getItem(draftKey(draftName)), localDay());
      } catch {
        // No storage (a private window): the form simply starts empty.
      }
    }
    // Browser storage can only be read after hydration, so this one read sets state here.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setDraft(d && worthRestoring(d) ? d : null);
  }, [draftName]);
  return <SessionFormInner key={draft ? "draft" : "fresh"} {...props} draft={draft ?? null} draftReady={draft !== undefined} />;
}

/** The reader's own date, as a draft is dated. */
const localDay = () => new Date().toLocaleDateString("en-CA");

function SessionFormInner({
  draft,
  draftReady,
  draftName,
  options,
  save,
  initial,
  submitLabel,
  cancelHref,
  hidden,
  onWhereWhen,
  skiOwner = null,
  skiOwnerName,
  shop,
  busySkis = [],
}: {
  /** The unsaved draft to start from (SessionForm reads it), or null. */
  draft: Draft | null;
  /** False until the browser's draft has been looked for: nothing is saved before. */
  draftReady: boolean;
  /** Where this form's draft is kept, e.g. "record:me:new"; none, no draft. */
  draftName?: string;
  options: FormOptions;
  save: (prev: SessionFormState, data: FormData) => Promise<SessionFormState>;
  initial?: SessionInitial;
  submitLabel: string;
  /** Where Cancel goes when the page was opened directly; otherwise it returns to the page the person came from. */
  cancelHref: string;
  /** Extra fields sent with the form, e.g. the forecast "Record today's wax" saves. */
  hidden?: Record<string, string>;
  /** Told the venue and the moment (ISO, or null while the time is incomplete) whenever either changes. */
  onWhereWhen?: (venueId: string, at: string | null) => void;
  /** Whose skis the form lists (a skier id, or null for the account holder): a pair added here is theirs. */
  skiOwner?: string | null;
  /** Their name, for the label: "Anna E's Skis". */
  skiOwnerName?: string;
  /** Pairs with an unfinished job of their own today (ShopForm). */
  busySkis?: string[];
  /** A shop's wax job (step 2 of shop accounts): its number, the temperature it is for, the Hot Box, and Suggest on each layer. */
  shop?: { transaction: string; expected: number | null; hotBox: boolean; /** Saved as finished before: no Save for later. */ finished: boolean; /** Today's wax, for a new job to begin with (lib/shop/day-wax.ts). */ dayWax?: Omit<LayerDraft, "key">[]; /** Today's wax is not set, and there is a last one to use again. */ lastDayWax?: boolean; /** Where the expected temperature came from, when Today's wax filled it in. */ expectedFor?: string };
}) {
  const [state, action, pending] = useActionState<SessionFormState, FormData>(save, {});
  // Use it anyway, for the next submit only: the number it was tapped for, and which button had been pressed.
  const refused = useRef<HTMLDivElement>(null);
  const allow = useRef<{ number: string; later: boolean } | null>(null);
  // Waxes added from a layer (Add a wax…) join the box's list for every layer at once.
  const saved = (draft?.state ?? {}) as Partial<DraftState>;
  const [addedWaxes, setAddedWaxes] = useState<WaxOption[]>(saved.addedWaxes ?? []);
  // Pairs added from the skis list (Add a pair of skis…), likewise.
  const [addedSkis, setAddedSkis] = useState<FormOptions["skis"]>(saved.addedSkis ?? []);
  // A shop's new customer has no skis yet, or none but the pair already under way, so the boxes for a pair are open.
  const [addingSki, setAddingSki] = useState(Boolean(shop) && options.skis.every((k) => busySkis.includes(k.id)) && !saved.addedSkis?.length);
  const allOptions: FormOptions = {
    ...options,
    skis: [...options.skis, ...addedSkis.filter((a) => !options.skis.some((k) => k.id === a.id))],
    waxes: [...options.waxes, ...addedWaxes.filter((a) => !options.waxes.some((w) => w.id === a.id))].sort((a, b) => a.label.localeCompare(b.label)),
  };
  const [technique, setTechnique] = useState<Technique | "">(saved.technique ?? initial?.technique ?? "");
  const [skiId, setSkiId] = useState(saved.skiId ?? initial?.ski_id ?? "");
  const [mode, setMode] = useState(saved.mode ?? initial?.mode ?? "recreational");
  const [venue, setVenue] = useState(saved.venue ?? initial?.venue_id ?? "");
  const [tags, setTags] = useState<string[]>(saved.tags ?? initial?.finish_tags ?? []);
  const [layers, setLayers] = useState<LayerDraft[]>(() =>
    saved.layers?.length
      ? withoutEmptyExtras(saved.layers).map((l) => ({ ...l, key: nextKey++ }))
      : initial?.layers.length
        ? initial.layers.map((l) => ({ ...l, key: nextKey++ }))
        : // A day with only grip wax set still asks for the glide.
          dayStart(shop?.dayWax ?? []),
  );
  // The time and zone are set in the browser, after the first render, so the
  // page drawn on the server (which has no idea where you are) matches.
  const client = useIsClient();
  const [opened] = useState(() => new Date().toISOString());
  const [whenEdited, setWhen] = useState<string | null>(saved.when ?? null);
  const when = whenEdited ?? (client ? toLocalInput(initial?.occurred_at ?? opened) : "");
  const tz = client ? String(new Date().getTimezoneOffset()) : "";

  const classic = technique === "classic";
  // Record a wax job (record=1): waxing done before skiing, so no rating here.
  const recording = hidden?.record === "1";
  // Waxed, not skied on yet: the date is the waxing, and there is no venue yet.
  const later = recording && hidden?.later === "1";
  // Adding a layer folds the ones already filled in: a new key opens a row afresh, and one with a wax starts folded.
  const [folds, setFolds] = useState<Record<number, number>>({});
  const addLayerOf = (zone: Zone, role?: string) => {
    setFolds((f) => ({ ...f, ...Object.fromEntries(layers.filter(hasWax).map((l) => [l.key, (f[l.key] ?? 0) + 1])) }));
    setLayers((ls) => [...ls, blankLayer(zone, role)]);
  };
  // A shop's customer with a few pairs: one tap on the pair, which also says Skate or Classic. A long list stays a pull-down.
  const asButtons = Boolean(shop) && allOptions.skis.length > 0 && allOptions.skis.length <= SKI_BUTTONS;
  // A shop's date, kind, temperature and finish, folded under the waxes; its line says what is in it.
  const more = useRef<HTMLDetailsElement>(null);
  const [air, setAir] = useState(() => s([draft?.fields.expected_temp_c].flat()[0] ?? shop?.expected));
  const shownLayers = layersFor(layers, technique, allOptions.skis.find((k) => k.id === skiId)?.category);
  const canAdd = (zone: Zone) => shownLayers.every((l) => l.zone !== zone || hasWax(l));
  const skisForTechnique = allOptions.skis.filter((k) => !technique || k.technique === technique);
  const a = initial?.actual ?? {};
  const hasActual = Object.values(a).some((v) => v !== null && v !== "" && v !== true && v !== false);

  // The draft: saved a moment after each change, once the browser has been
  // checked for one; cleared by Save and Cancel; "Start over" throws it away.
  const formRef = useRef<HTMLFormElement>(null);
  const off = useRef(false);
  const skip = useMemo(() => new Set([...STATE_FIELDS, ...Object.keys(hidden ?? {})]), [hidden]);
  // The latest state, for a save made from a plain browser listener (below).
  const latest = useRef<DraftState | null>(null);
  useEffect(() => {
    latest.current = {
    technique,
    skiId,
    mode,
    venue,
    tags,
    when: whenEdited,
    layers: layers.map((l) => {
      const { key, ...rest } = l;
      void key;
      return rest;
    }),
    addedWaxes,
    addedSkis,
  };
  });
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  // What the job began with, not what Today's wax says when an unfinished one is opened again.
  const [prefilled, setPrefilled] = useState(() => (draft ? draft.prefilled : shop?.expectedFor ? { expected_temp_c: s(shop.expected) } : undefined));
  const saveDraftSoon = useCallback(() => {
    if (!draftName || !draftReady || off.current) return;
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      const form = formRef.current;
      if (!form || off.current || !latest.current) return;
      const d: Draft = { v: 1, day: localDay(), at: new Date().toISOString(), state: latest.current, ...(prefilled && { prefilled }), fields: draftFields(new FormData(form).entries(), skip) };
      try {
        localStorage.setItem(draftKey(draftName), JSON.stringify(d));
      } catch {
        // Storage full or refused: the form still works, just without a draft.
      }
    }, 500);
  }, [draftName, draftReady, skip, prefilled]);
  // Plain browser listeners, not React state: redrawing the whole form on every
  // keystroke left the Add a wax and Add a pair of skis boxes unable to take typing.
  useEffect(() => {
    const form = formRef.current;
    if (!form) return;
    for (const type of ["input", "change", "click"]) form.addEventListener(type, saveDraftSoon);
    return () => {
      for (const type of ["input", "change", "click"]) form.removeEventListener(type, saveDraftSoon);
      if (timer.current) clearTimeout(timer.current);
    };
  }, [saveDraftSoon]);
  const discardDraft = () => {
    off.current = true;
    try {
      if (draftName) localStorage.removeItem(draftKey(draftName));
    } catch {
      // Nothing to clear.
    }
  };
  // The plain fields (notes, conditions…) are not React state: put the draft's back in place.
  useEffect(() => {
    const form = formRef.current;
    if (!form || !draft) return;
    for (const [name, value] of Object.entries(draft.fields)) {
      const values = Array.isArray(value) ? value : [value];
      for (const el of Array.from(form.elements)) {
        const input = el as HTMLInputElement;
        if (input.name !== name) continue;
        if (input.type === "radio" || input.type === "checkbox") input.checked = values.includes(input.value);
        else input.value = values[0] ?? "";
        // A restored field inside a closed fold opens it, so nothing restored is hidden.
        if (input.value && draft.prefilled?.[name] !== input.value) for (let d = input.closest("details"); d; d = d.parentElement?.closest("details") ?? null) d.open = true;
      }
    }
  }, [draft]);
  // A restored venue or time: the forecast card above follows it, as when changed by hand.
  useEffect(() => {
    if (draft && (saved.venue || saved.when)) onWhereWhen?.(venue, momentOf(when));
    // Once, for the draft restored on opening.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draft]);
  // A refused save keeps the draft: Save cleared it, so write it again.
  useEffect(() => {
    if (state.error) {
      off.current = false;
      saveDraftSoon();
      // What was refused may be folded away under a shop's More.
      if (more.current && /temperature|date|time/i.test(state.error)) more.current.open = true;
      // Save stays in reach all the way up a long form, so the reason may be off the screen.
      refused.current?.scrollIntoView({ block: "center" });
    }
  }, [state, saveDraftSoon]);

  const update = (key: number, change: Partial<LayerDraft>) =>
    setLayers((ls) => ls.map((l) => (l.key === key ? { ...l, ...change, day: undefined } : l)));
  const move = (key: number, by: -1 | 1) =>
    setLayers((ls) => {
      const i = ls.findIndex((l) => l.key === key);
      // Its neighbour on the screen: a layer these skis do not take is in the list but not shown.
      const at = shownLayers.findIndex((l) => l.key === key);
      const next = shownLayers[at + by]?.key;
      const j = ls.findIndex((l) => l.key === next);
      if (i < 0 || at < 0 || j < 0) return ls;
      const copy = [...ls];
      [copy[i], copy[j]] = [copy[j], copy[i]];
      return copy;
    });

  // A layer's Suggest, for a shop: from the temperature under More.
  const suggest = shop
    ? async (l: LayerDraft): Promise<LayerSuggestion> => {
        const box = formRef.current?.elements.namedItem("expected_temp_c") as HTMLInputElement | null;
        if (more.current && box && (box.validity.badInput || !box.value.trim())) {
          // It is folded away under More, so it is opened at the box.
          more.current.open = true;
          box.focus();
          return { waxId: null, note: box.validity.badInput ? "Expected temperature is not a number yet." : "Fill in Expected temperature, under More, then tap Suggest again." };
        }
        try {
          return await suggestForLayer({ skiId, technique, mode, expected: box?.value ?? "", zone: l.zone, role: l.layer_role });
        } catch {
          return { waxId: null, note: "Could not get a suggestion. Check the connection and try again." };
        }
      }
    : undefined;

  // Today's wax was not set: the last one, for this job and the rest of the day.
  const [repeating, setRepeating] = useState(false);
  const [repeatError, setRepeatError] = useState<string | null>(null);
  const fillLastDayWax = async () => {
    setRepeating(true);
    setRepeatError(null);
    const r: DayWaxState = await repeatDayWax().catch(() => ({ error: "Today's wax was not set. Check the connection and try again." }));
    setRepeating(false);
    if (!r.start) return setRepeatError(r.error ?? "Today's wax was not set. Try again.");
    const { layers: day, expected } = r.start;
    // A wax picked while it was being fetched stays.
    setLayers((ls) => (ls.some(hasWax) ? ls : dayStart(day)));
    const box = formRef.current?.elements.namedItem("expected_temp_c") as HTMLInputElement | null;
    if (expected !== null && box && !box.value && !box.validity.badInput) {
      box.value = s(expected);
      setAir(s(expected));
      setPrefilled({ expected_temp_c: s(expected) });
    }
  };

  const dateBox = (
        <label className={label}>
          {shop ? "Date of this wax job" : later ? "When you waxed" : "Date and time"}
          <input
            type="datetime-local"
            name="occurred_at"
            required
            value={when}
            onChange={(e) => {
              setWhen(e.target.value);
              onWhereWhen?.(venue, momentOf(e.target.value));
            }}
            className={field}
          />
        </label>
  );
  const modeChoice = (
        <fieldset className="grid grid-cols-2 gap-2">
          <legend className="sr-only">Recreational or race</legend>
          {MODES.map((m) => (
            <label key={m} className={choice}>
              <input type="radio" name="mode" value={m} checked={mode === m} onChange={() => setMode(m)} className="sr-only" />
              {MODE_LABELS[m]}
            </label>
          ))}
        </fieldset>
  );
  const expectedBox = shop && (
          <label className={label}>
            Expected temperature, °C
            <input name="expected_temp_c" type="number" step="any" defaultValue={s(shop.expected)} onChange={(e) => setAir(e.target.value)} autoComplete="off" className={field} />
            {shop.expectedFor && !draft && air === s(shop.expected) && <span className="font-normal">Filled in from today&apos;s wax, for {shop.expectedFor}. Change it if this customer skis somewhere else.</span>}
            <span className="font-normal text-muted">The air on the day they ski, if they know it. For example −8. Suggest uses it, and it shows when the label is scanned.</span>
          </label>
  );
  const glideFinish = (
      <details className={`${panelFold} [&[open]]:pb-4`} aria-label="Glide Finish" open={tags.length > 0 || Boolean(initial?.finish_notes) || undefined}>
        <summary className={panelFoldHead}>
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="font-display text-lg font-semibold">Glide Finish</span>
            <span className="truncate text-sm text-muted">{tags.length > 0 ? tags.join(" → ") : "Optional · brushing, structure, polish"}</span>
          </span>
        </summary>
        <div className="flex flex-wrap gap-2">
          {/* Each tap adds the step to the end of the sequence, so a step can
              come more than once (brass, nylon, brass…). Undo and Clear below
              take steps back out. */}
          {FINISH_TAGS.map((t) => {
            const times = tags.filter((x) => x === t).length;
            return (
              <button
                key={t}
                type="button"
                aria-label={times ? `${t}, used ${times} ${times === 1 ? "time" : "times"}; add again` : `Add ${t}`}
                onClick={() => setTags((ts) => [...ts, t])}
                className={`min-h-11 rounded-full border px-3 text-sm ${times ? "border-accent bg-tile font-semibold" : "border-line"}`}
              >
                {t}
                {times > 1 ? ` ×${times}` : ""}
              </button>
            );
          })}
        </div>
        {/* The tapped steps, in the order tapped (the order they are saved
            in, and shown on the session page), with Undo last and Clear.
            Above the notes but outside their label: a button inside it would
            become the label's control, and tapping "Finish notes" would Undo. */}
        {tags.length > 0 && (
          <div className="-mb-2 flex flex-wrap items-center gap-x-3 rounded-lg bg-tile px-3 py-1 text-sm">
            <span aria-live="polite" className="min-w-0 flex-1 py-1">
              {tags.join(" → ")}
            </span>
            <span className="flex shrink-0 gap-3">
              <button type="button" onClick={() => setTags((ts) => ts.slice(0, -1))} className="min-h-11 text-link underline">
                Undo last
              </button>
              <button type="button" onClick={() => setTags([])} className="min-h-11 text-link underline">
                Clear
              </button>
            </span>
          </div>
        )}
        <label className={label}>
          Finish notes
          <textarea name="finish_notes" rows={2} defaultValue={s(initial?.finish_notes)} placeholder="Order, passes, rill tool and insert…" className="w-full rounded-lg border border-line bg-surface px-3 py-2 text-base" />
        </label>
      </details>
  );

  return (
    <form
      ref={formRef}
      // The server checks every field and says what is missing beside Save.
      // The browser's own check is off: Classic/Skate are visually hidden
      // radios, so on iPad a missing technique blocked Save with no message.
      noValidate
      // Enter presses a form's first button, here Save for later, and a scanner types
      // Enter after every number: a shop's job is saved by a tap and nothing else.
      onKeyDown={(e) => {
        if (!shop || e.key !== "Enter" || e.nativeEvent.isComposing || !(e.target instanceof HTMLInputElement)) return;
        e.preventDefault();
        e.target.blur();
      }}
      // Submitted by hand so a refused save keeps what was typed.
      onSubmit={(e) => {
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        data.set(
          "layers",
          JSON.stringify(
            shownLayers.map((l) => {
              const { key, day, ...layer } = l;
              void key; // React's list key, not data
              void day; // only for the screen
              return layer;
            }),
          ),
        );
        data.set("finish_tags", tags.join(", "));
        // Save for later, a shop's second button.
        if ((e.nativeEvent as SubmitEvent).submitter?.getAttribute("name") === "unfinished") data.set("unfinished", "1");
        if (allow.current) {
          data.set("allow_transaction", allow.current.number);
          if (allow.current.later) data.set("unfinished", "1");
          allow.current = null;
        }
        // Saved for real now; a refused save writes the draft again (above).
        discardDraft();
        startTransition(() => action(data));
      }}
      className="flex flex-col gap-5"
    >
      {/* A shop's new job was picked by name a moment ago, so it needs no telling. */}
      {draft && !draftName?.startsWith("shop:") && (
        <p role="status" className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-accent bg-tile p-3 text-sm">
          <span>
            {draftName?.startsWith("edit:")
              ? "You changed this wax job earlier today and didn't save it, so your changes are back. They count only once you save."
              : "You started this wax job earlier today and didn't save it, so it's back as you left it. It isn't in My Sessions until you tap Save."}
          </span>
          <button
            type="button"
            onClick={() => {
              discardDraft();
              window.location.reload();
            }}
            className="inline-flex min-h-11 items-center text-link underline"
          >
            Start over
          </button>
        </p>
      )}
      <input type="hidden" name="tz_offset" value={tz} />
      {/* Whose skis the list shows: Save refuses "Not set" while that skier has a pair of the technique (pairMissing). */}
      <input type="hidden" name="ski_owner" value={skiOwner ?? ""} />
      {hidden && Object.entries(hidden).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}

      {shop && (
        // One line, as the waxes should not start a screen further down (the owner's chosen drawing, 31 December 2026).
        <section className="rounded-xl border border-line bg-surface px-4 py-2" aria-label="Transaction number">
          <label className="flex items-center justify-between gap-3 text-sm font-medium">
            Transaction number
            <input name="transaction_no" defaultValue={shop.transaction} maxLength={60} autoComplete="off" autoCapitalize="none" autoCorrect="off" spellCheck={false} className="min-h-11 w-1/2 min-w-0 rounded-lg border border-line bg-surface px-3 text-base" />
          </label>
          {/* Asked of the customer, never of the shop: an edit carries what they said through unchanged. */}
          {initial &&
            (["glide_rating", "grip_rating", "durability_rating", "durability_km", "durability_hours", "kick_feel", "notes"] as const).map((k) => <input key={k} type="hidden" name={k} value={s(initial[k])} />)}
        </section>
      )}

        {/* No Skied / Planned switch: a session counts as done once it is rated
            (statusFor). The previous status rides along so an older, unrated
            session that was already done stays done. */}
        {initial?.status && <input type="hidden" name="status" value={initial.status} />}
      {/* Recording, the time is now and the venue Today's, so this folds to
          one line (the workflow review: the form opens as the layers and Save).
          A <details>, not a conditional: folded, the fields stay in the form. */}
      {!shop && (
      <details className={section} aria-label="When and where" open={!recording || venue === "new" || undefined}>
        <summary className="flex min-h-11 cursor-pointer items-center gap-2 font-semibold">
          <span>{later ? "When you waxed" : "When and where"}</span>
          {/* The server's wording of a date can differ from the phone's; the phone's wins. */}
          <span suppressHydrationWarning className="min-w-0 truncate text-sm font-normal text-muted">
            · {whenText(when)}
            {!later && ` · ${options.venues.find((v) => v.id === venue)?.name ?? "no venue"}`}
          </span>
        </summary>
        {dateBox}
        {later ? (
          <input type="hidden" name="venue_id" value="" />
        ) : (
        <label className={label}>
          Venue
          <select name="venue_id" value={venue} onChange={(e) => {
              setVenue(e.target.value);
              onWhereWhen?.(e.target.value, momentOf(when));
            }} className={field}>
            <option value="">Not set</option>
            {options.venues.filter((v) => !v.hidden || v.id === initial?.venue_id).map((v) => (
              <option key={v.id} value={v.id}>
                {v.name}
              </option>
            ))}
            <option value="new">New venue…</option>
          </select>
        </label>
        )}
        {!later && venue === "new" && (
          <input name="new_venue_name" placeholder="e.g. Lake Louise, Canmore Nordic Centre" aria-label="New venue name" className={field} />
        )}
      </details>
      )}

      <section aria-labelledby="skis-h" className="flex flex-col gap-2">
        <h2 id="skis-h" className={heading}>
          {asButtons ? "Which skis?" : "Skis and technique"}
        </h2>
        <div className={panel} data-todo={asButtons && !skiId ? "" : undefined}>
        {asButtons ? (
          <fieldset className="flex flex-col gap-2 border-b-0 px-4 pt-3">
            <legend className="sr-only">{skisLabel(skiOwnerName)}</legend>
            {/* The pair says how it is skied, so nothing asks Skate or Classic. */}
            <input type="hidden" name="technique" value={technique} />
            {allOptions.skis.map((k) => (
              <label
                key={k.id}
                className="group flex min-h-14 cursor-pointer items-center gap-3 rounded-lg border border-line bg-surface px-3 py-2 active:bg-tile has-[:checked]:border-accent has-[:checked]:bg-accent has-[:checked]:text-on-accent has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-accent"
              >
                <input
                  type="radio"
                  name="ski_id"
                  value={k.id}
                  checked={skiId === k.id}
                  onChange={() => {
                    setSkiId(k.id);
                    setTechnique(k.technique);
                  }}
                  className="sr-only"
                />
                <span aria-hidden className={`flex size-6 shrink-0 items-center justify-center rounded-full border-2 text-sm font-bold ${skiId === k.id ? "border-on-accent bg-on-accent text-accent" : "border-muted"}`}>
                  {skiId === k.id ? "✓" : ""}
                </span>
                <span className="flex min-w-0 flex-col">
                  <span className="font-semibold wrap-anywhere">{skiOwnerName ? k.name.replace(`${skiOwnerName}: `, "") : k.name}</span>
                  <span className={`text-sm ${skiId === k.id ? "" : "text-muted"}`}>
                    {/* "Waxable", without its "(grip wax)": one line on a phone. */}
                    {[TECHNIQUE_LABELS[k.technique], k.technique === "classic" && k.category && SKI_CATEGORY_LABELS[k.category].split(" (")[0]].filter(Boolean).join(" · ")}
                    {k.code && <span className="whitespace-nowrap"> · {showSkiCode(k.code)}</span>}
                  </span>
                </span>
              </label>
            ))}
          </fieldset>
        ) : (
        <fieldset className="px-4 py-3">
          <legend className="sr-only">Technique</legend>
          <div className="grid grid-cols-2 gap-2">
            {TECHNIQUES.map((t) => (
              <label key={t} className={choice}>
                <input
                  type="radio"
                  name="technique"
                  value={t}
                  required
                  checked={technique === t}
                  onChange={() => {
                    setTechnique(t);
                    if (skiId && allOptions.skis.find((k) => k.id === skiId)?.technique !== t) setSkiId("");
                  }}
                  className="sr-only"
                />
                {TECHNIQUE_LABELS[t]}
              </label>
            ))}
          </div>
        </fieldset>
        )}
        <div className={`flex flex-col gap-2 px-4 ${asButtons ? "pt-1" : "py-3"}`}>
        {!asButtons && (
        <label className={label}>
          {skisLabel(skiOwnerName)}
          <select
            name="ski_id"
            value={skiId}
            // Orange until chosen, when Save would refuse without it: always for a shop, else with a pair to pick.
            data-todo={!skiId && (shop || skisForTechnique.length > 0) ? "" : undefined}
            onChange={(e) => {
              setSkiId(e.target.value);
              const ski = allOptions.skis.find((k) => k.id === e.target.value);
              if (ski) setTechnique(ski.technique);
            }}
            className={field}
          >
            <option value="">{skisForTechnique.length > 0 ? "Choose the skis" : "Not set"}</option>
            {skisForTechnique.map((k) => (
              <option key={k.id} value={k.id}>
                {k.name}
              </option>
            ))}
          </select>
        </label>
        )}
        {/* A link under the list, not a choice in it: an Add… choice in a pull-down opened nothing on iPad. */}
        {!addingSki && (
          <button type="button" onClick={() => setAddingSki(true)} className="-mt-1 inline-flex min-h-11 items-center self-start text-sm text-link underline">
            {shop && skiOwnerName ? `+ Add a pair of skis for ${skiOwnerName}` : "+ Add a pair of skis to the list"}
          </button>
        )}
        {/* Adding a pair here keeps the wax job: leaving for the Wax box used to lose it. */}
        {addingSki && (
          <AddSkiInline
            owner={skiOwner}
            forName={shop ? skiOwnerName : undefined}
            technique={technique || null}
            onAdded={(k) => {
              setAddedSkis((ks) => [...ks, { id: k.id, name: k.name, technique: k.technique, category: k.category as FormOptions["skis"][number]["category"], skier_id: k.skier_id }]);
              setSkiId(k.id);
              setTechnique(k.technique);
              setAddingSki(false);
            }}
            onCancel={() => setAddingSki(false)}
          />
        )}
        </div>
        {!shop && (
        <div className="flex flex-col gap-3 px-4 py-3">
        {modeChoice}
        {mode === "race" && (
          <div className="grid grid-cols-2 gap-3">
            <label className={`${label} col-span-2`}>
              Event
              <input name="event_name" defaultValue={s(initial?.event_name)} placeholder="e.g. Canmore Loppet" className={field} />
            </label>
            <label className={label}>
              Distance, km
              <input name="event_distance_km" inputMode="decimal" defaultValue={s(initial?.event_distance_km)} className={field} />
            </label>
            <label className={label}>
              Result
              <input name="event_result" defaultValue={s(initial?.event_result)} placeholder="e.g. 12th, 1:24:30" className={field} />
            </label>
          </div>
        )}
        </div>
        )}
        </div>
      </section>

      {/* One panel, a row per layer with its wax's tin colour, as the plan on the session page. */}
      <section aria-labelledby="layers-h" className="flex flex-col gap-2">
        <div className="flex items-baseline justify-between gap-3">
          <h2 id="layers-h" className={heading}>
            What went on the skis
          </h2>
          {shownLayers.length > 0 && (
            <span className="text-sm text-muted">
              {shownLayers.length} {shownLayers.length === 1 ? "layer" : "layers"}
            </span>
          )}
        </div>
        {shop?.lastDayWax && !layers.some(hasWax) && (
          <div className="flex flex-col items-start gap-2 rounded-lg border border-line bg-surface px-4 py-3">
            <p className="text-sm">Today&apos;s wax is not set. Use the last one for this wax job, and every one you start today.</p>
            <button type="button" disabled={repeating} onClick={() => void fillLastDayWax()} className={btnSecondary}>
              {repeating ? "Filling in…" : "Same wax as last time"}
            </button>
            {repeatError && (
              <p role="alert" className="text-sm text-danger">
                {repeatError}
              </p>
            )}
          </div>
        )}
        <div className={panel}>
        {shownLayers.length === 0 && <p className="px-4 py-3 text-sm text-muted">No layers yet.</p>}
        {shownLayers.length > 0 && (
        <ol className="divide-y divide-line">
          {shownLayers.map((l, i) => (
            <LayerRow
              key={`${l.key}:${folds[l.key] ?? 0}`}
              n={i + 1}
              layer={l}
              options={allOptions}
              suggest={suggest}
              onWaxAdded={(w) => setAddedWaxes((ws) => (ws.some((x) => x.id === w.id) ? ws : [...ws, w]))}
              first={i === 0}
              last={i === shownLayers.length - 1}
              onChange={(c) => update(l.key, c)}
              onMove={(by) => move(l.key, by)}
              onRemove={() => setLayers((ls) => ls.filter((x) => x.key !== l.key))}
            />
          ))}
        </ol>
        )}
        {/* Another layer is a tap, and only once the last one has its wax (the owner's call): most jobs have one. */}
        {(canAdd("glide") || (classic && canAdd("grip"))) && (
        <div className="flex flex-wrap gap-2 px-4 py-3">
          {canAdd("glide") && (
            <button type="button" onClick={() => addLayerOf("glide", shownLayers.some((l) => l.zone === "glide") ? "" : "temperature")} className={`${addLayer} flex-1`}>
              {shownLayers.some((l) => l.zone === "glide") ? "+ Another glide layer" : "+ Glide layer"}
            </button>
          )}
          {classic && canAdd("grip") && (
            <button type="button" onClick={() => addLayerOf("grip", "kick")} className={`${addLayer} flex-1`}>
              {shownLayers.some((l) => l.zone === "grip") ? "+ Another grip layer" : "+ Grip layer"}
            </button>
          )}
        </div>
        )}
        </div>
        {/* Under the wax, not over it: the row itself says Today's wax, and must show on a phone without scrolling. */}
        {shownLayers.some((l) => l.day) && <p className="rounded-lg border border-line bg-surface px-4 py-2 text-sm">Filled in with today&apos;s wax. Edit a layer to change it for this customer only.</p>}
        {allOptions.waxes.length === 0 && (
          <p className="text-sm text-muted">Your wax box is empty: tap + Add a wax to the list under a layer to find a wax and put it in your box as you go.</p>
        )}
      </section>

      {/* Optional, so folded until wanted; open when it already holds something (an edit, a restored draft). */}
      <div className={panel}>
      {shop ? (
        <details
          ref={more}
          className="group"
          aria-label="More"
        >
          <summary className={`${panelFoldHead} px-4`}>
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="font-display text-lg font-semibold">More</span>
              <span suppressHydrationWarning className="text-sm text-muted">
                {[dayText(when), MODE_LABELS[mode as keyof typeof MODE_LABELS], air.trim() && Number.isFinite(Number(air)) ? temp(Number(air)) : "no temperature"].join(" · ")}
              </span>
              <span className="truncate text-sm text-muted">{tags.length > 0 ? tags.join(" → ") : "Glide Finish"}</span>
            </span>
          </summary>
          <div className="flex flex-col gap-4 px-4 pb-4">
            {dateBox}
            {modeChoice}
            {expectedBox}
          </div>
          <div className="border-t border-line">{glideFinish}</div>
        </details>
      ) : (
        glideFinish
      )}

      {/* A step of the waxing, not a wax (the owner's idea): stored warm so the base takes in the most wax. */}
      {shop && (
        <label className="flex min-h-16 cursor-pointer items-center gap-3 px-4 py-2 active:bg-tile">
          <input type="checkbox" name="hot_box" defaultChecked={shop.hotBox} className="size-6 shrink-0 accent-accent" />
          <span className="flex flex-col">
            <span className="font-display text-lg font-semibold">Hot Box</span>
            <span className="text-sm text-muted">Stored warm after waxing for at least 24 hours</span>
          </span>
        </label>
      )}

      {/* Wax for a future ski: no day yet, so no conditions to describe (the owner's call); they come when it is skied and rated. */}
      {!later && (
      <details className={`${panelFold} [&[open]]:pb-4`} open={hasActual || undefined}>
        <summary className={panelFoldHead}>
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="font-display text-lg font-semibold">Actual Conditions on the day</span>
            <span className="truncate text-sm text-muted">Optional · snow, snowball test, track</span>
          </span>
        </summary>
        <p className="text-sm text-muted">Describe the actual snow conditions so they can be matched to similar days in your History.</p>
        <div className="grid grid-cols-2 gap-3">
          <label className={label}>
            Snow temp, °C
            <input name="snow_temp_c" type="number" step="any" defaultValue={s(a.snow_temp_c)} placeholder="e.g. -6" className={field} />
          </label>
          <label className={label}>
            Air temp, °C
            <input name="air_temp_c" type="number" step="any" defaultValue={s(a.air_temp_c)} placeholder="e.g. -4" className={field} />
          </label>
          <label className={label}>
            Air humidity, %
            <input name="air_rh_pct" inputMode="numeric" defaultValue={s(a.air_rh_pct)} placeholder="e.g. 70" className={field} />
          </label>
          <label className={label}>
            New snow, cm
            <input name="new_snow_cm" inputMode="decimal" defaultValue={s(a.new_snow_cm)} className={field} />
          </label>
        </div>
        <fieldset className="flex flex-col gap-1">
          <legend className="mb-1 text-sm font-medium">Snowball test</legend>
          <div className="grid gap-2">
            {HUMIDITY_BANDS.map((b) => (
              <label key={b} className={choice}>
                <input type="radio" name="snow_humidity_band" value={b} defaultChecked={a.snow_humidity_band === b} className="sr-only" />
                {SNOWBALL[b] ?? HUMIDITY_LABELS[b]}
              </label>
            ))}
          </div>
        </fieldset>
        <SnowTypeField defaultValue={s(a.snow_type) as SnowType | ""} allowBlank labelClass={label} fieldClass={field} />
        <div className="grid grid-cols-2 gap-3">
          <label className={label}>
            Sky
            <select name="sky" defaultValue={s(a.sky)} className={field}>
              <option value="">Not set</option>
              {SKIES.map((t) => (
                <option key={t} value={t}>
                  {SKY_LABELS[t]}
                </option>
              ))}
            </select>
          </label>
          <label className={label}>
            Track
            <select name="track" defaultValue={s(a.track)} className={field}>
              <option value="">Not set</option>
              {TRACKS.map((t) => (
                <option key={t} value={t}>
                  {TRACK_LABELS[t]}
                </option>
              ))}
            </select>
          </label>
          <label className={label}>
            Wind, km/h
            <input name="wind_kmh" inputMode="decimal" defaultValue={s(a.wind_kmh)} className={field} />
          </label>
          {/* Beside wind: needles, leaves or dirt on the track slow a ski and wear the wax. */}
          <label className={label}>
            Debris
            <select name="debris" defaultValue={s(a.debris)} className={field}>
              <option value="">Not set</option>
              {DEBRIS.map((d) => (
                <option key={d} value={d}>
                  {DEBRIS_LABELS[d]}
                </option>
              ))}
            </select>
          </label>
        </div>
      </details>
      )}
      </div>

      {/* Recording a wax job is done before skiing: rating comes later, on the
          session's own page (the rating step), so the form asks nothing of it. */}
      {!recording && (
      <section className={section} aria-label="How it went">
        <h2 className="font-semibold">How it went</h2>
        <p className="-mt-2 text-sm text-muted">Any rating marks the session as done.</p>
        <Rating name="glide_rating" legend="Glide" initial={initial?.glide_rating} />
        {classic && <Rating name="grip_rating" legend="Grip" initial={initial?.grip_rating} />}
        {classic && (
          <fieldset className="flex flex-col gap-1">
            <legend className="mb-1 text-sm font-medium">Kick</legend>
            <div className="grid grid-cols-3 gap-2">
              {KICK_FEELS.map((k) => (
                <label key={k} className={choice}>
                  <input type="radio" name="kick_feel" value={k} defaultChecked={initial?.kick_feel === k} className="sr-only" />
                  {KICK_FEEL_LABELS[k]}
                </label>
              ))}
            </div>
          </fieldset>
        )}
        <Rating name="durability_rating" legend="Lasted" initial={initial?.durability_rating} />
        <div className="grid grid-cols-2 gap-3">
          <label className={label}>
            Lasted, km
            <input name="durability_km" inputMode="decimal" defaultValue={s(initial?.durability_km)} className={field} />
          </label>
          <label className={label}>
            Lasted, hours
            <input name="durability_hours" inputMode="decimal" defaultValue={s(initial?.durability_hours)} className={field} />
          </label>
        </div>
        <label className={label}>
          Notes
          <textarea name="notes" rows={3} defaultValue={s(initial?.notes)} className="w-full rounded-lg border border-line bg-surface px-3 py-2 text-base" />
        </label>
        {/* The owner's request (12 December 2026): the Strava link and pace can be corrected here too. */}
        <StravaLinkField id="edit-strava" initial={initial?.strava_url} labelClass="text-sm font-medium" />
        <PaceField initial={initial?.pace_s_per_km} />
      </section>
      )}

      {/* On a card: no text sits on the background photo. */}
      {state.error && (
        <div ref={refused} className="flex flex-col gap-3 rounded-xl border border-line bg-surface p-4">
          <p role="alert" className="text-sm text-danger">
            {state.error}
          </p>
          {state.staff && (
            <div className={panel}>
              <TechRows tech={null} staff={state.staff} onPicked={() => formRef.current?.requestSubmit()} />
            </div>
          )}
          {state.sameNumber && (
            <UseAnyway
              pending={pending}
              onUse={() => {
                allow.current = { number: state.sameNumber!, later: Boolean(state.later) };
                formRef.current?.requestSubmit();
              }}
            />
          )}
        </div>
      )}
      {/* Stays above the tab bar while the form scrolls, as I'm Done Waxing does on the session page. */}
      <div className={`${stickyBar} flex gap-2`}>
        {/* Leaving saves nothing: a repeated prep or a new session only exists once saved. */}
        {/* Cancel throws the draft away too: leaving by Cancel means "not this one". */}
        {shop && !shop.finished ? (
          // In place of Cancel, which is at the top: skis come in before they are waxed.
          <button
            type="submit"
            name="unfinished"
            value="1"
            disabled={pending}
            className="min-h-14 rounded-xl border border-line bg-surface px-5 font-semibold active:bg-tile disabled:opacity-50"
          >
            Save for later
          </button>
        ) : (
        <span onClickCapture={discardDraft} className="contents">
          <BackLink fallback={cancelHref} className="flex min-h-14 items-center justify-center rounded-xl border border-line bg-surface px-5 font-semibold active:bg-tile">
            Cancel
          </BackLink>
        </span>
        )}
        <button
          type="submit"
          disabled={pending}
          className="font-display min-h-14 flex-1 rounded-xl bg-accent px-4 text-lg font-semibold text-on-accent active:opacity-70 disabled:opacity-50"
        >
          {pending ? "Saving…" : submitLabel}
        </button>
      </div>
    </form>
  );
}

function Rating({ name, legend, initial }: { name: string; legend: string; initial?: number | null }) {
  return (
    <fieldset className="flex flex-col gap-1">
      <legend className="mb-1 text-sm font-medium">{legend}</legend>
      <div className="grid grid-cols-6 gap-1">
        <label className={choice}>
          <input type="radio" name={name} value="" defaultChecked={!initial} className="sr-only" />–
        </label>
        {[1, 2, 3, 4, 5].map((n) => (
          <label key={n} className={choice} title={RATING_WORDS[n]}>
            <input type="radio" name={name} value={n} defaultChecked={initial === n} className="sr-only" />
            {n}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

function LayerRow({
  n,
  layer,
  options,
  suggest,
  onWaxAdded,
  first,
  last,
  onChange,
  onMove,
  onRemove,
}: {
  n: number;
  layer: LayerDraft;
  options: FormOptions;
  /** A shop's Suggest button; nobody else has one here. */
  suggest?: (l: LayerDraft) => Promise<LayerSuggestion>;
  onWaxAdded: (w: WaxOption) => void;
  first: boolean;
  last: boolean;
  onChange: (c: Partial<LayerDraft>) => void;
  onMove: (by: -1 | 1) => void;
  onRemove: () => void;
}) {
  // Only the waxes for this layer's zone: glide waxes on a glide layer, grip
  // waxes on a grip layer. A skate ski has only glide layers, so it never
  // offers a kick wax. Cleaners and consumables follow, for cleaning layers;
  // the other zone's waxes are never offered (the owner's call).
  const own = options.waxes.filter((w) => w.group === layer.zone);
  const other = options.waxes.filter((w) => w.group === "solvent" || w.group === "consumable");
  // A wax typed by name (custom_product) opens as typed; otherwise the pull-down, even with an empty box (Add a wax… is in it).
  const typed = layer.user_product_id === "" && layer.custom_product !== "";
  const [typing, setTyping] = useState(typed);
  // Add a wax…: search the catalogue or add a new one, without leaving the job.
  const [adding, setAdding] = useState(false);
  const [asking, setAsking] = useState(false);
  const [said, setSaid] = useState<string | null>(null);
  // The wax says how it goes on (a liquid is never ironed); the pull-down can still be changed after.
  const choose = (id: string) => {
    const wax = options.waxes.find((w) => w.id === id);
    onChange({
      user_product_id: id,
      custom_product: "",
      method: methodForWax(wax) ?? layer.method,
      iron_temp_c: ironForWax(layer.iron_temp_c, options.waxes.find((x) => x.id === layer.user_product_id), wax),
    });
  };
  const small = "min-h-11 w-full rounded-lg border border-line bg-surface px-2 text-sm";
  // A layer with no wax yet opens to be filled in; a chosen one is a row, opened with Edit.
  const [open, setOpen] = useState(() => layer.user_product_id === "" && layer.custom_product === "");
  const wax = options.waxes.find((w) => w.id === layer.user_product_id);
  const [withoutRole] = useState(!layer.layer_role);
  const waxName = wax?.label ?? (layer.custom_product || "No wax chosen yet");
  const role = layer.layer_role ? LAYER_ROLE_LABELS[layer.layer_role as keyof typeof LAYER_ROLE_LABELS] : null;
  const how = [
    layer.method ? METHOD_LABELS[layer.method as keyof typeof METHOD_LABELS] : null,
    layer.method === "iron" && layer.iron_temp_c ? `${layer.iron_temp_c} °C` : null,
    layer.passes ? `${layer.passes} ${layer.zone === "grip" ? (layer.passes === "1" ? "layer" : "layers") : layer.passes === "1" ? "pass" : "passes"}` : null,
  ]
    .filter(Boolean)
    .join(" · ");

  const roleBox = (
      <label className={label}>
        Role
      <select value={layer.layer_role} onChange={(e) => onChange({ layer_role: e.target.value })} className={small}>
        <option value="">Choose…</option>
        {ZONE_ROLES[layer.zone].map((r) => (
          <option key={r} value={r}>
            {LAYER_ROLE_LABELS[r as keyof typeof LAYER_ROLE_LABELS]}
          </option>
        ))}
      </select>
      </label>
  );
  const howBoxes = (
    <>
      <div className="grid grid-cols-3 gap-2">
        <label className={label}>
          Method
        <select value={layer.method} onChange={(e) => onChange({ method: e.target.value })} className={small}>
          <option value="">Choose…</option>
          {METHODS.map((m) => (
            <option key={m} value={m}>
              {METHOD_LABELS[m]}
            </option>
          ))}
        </select>
        </label>
        <label className={label}>
          Iron °C
        <input
          value={layer.iron_temp_c}
          onChange={(e) => onChange({ iron_temp_c: e.target.value })}
          inputMode="numeric"
          disabled={layer.method !== "iron"}
          className={`${small} disabled:opacity-40`}
        />
        </label>
        <label className={label}>
          {layer.zone === "grip" ? "Layers" : "Passes"}
        <input
          value={layer.passes}
          onChange={(e) => onChange({ passes: e.target.value })}
          inputMode="numeric"
          className={small}
        />
        </label>
      </div>
      <label className={label}>
        Scraping and brushing
      <input
        value={layer.scrape_brush_steps}
        onChange={(e) => onChange({ scrape_brush_steps: e.target.value })}
        className={small}
      />
      </label>
      {/* The example under the box, never inside it (the owner's rule). */}
      <p className="-mt-2 text-xs text-muted">
        For example: {layer.zone === "grip" ? "corked between layers, 10 min outside" : "cooled 15 min, scraped, brass and nylon"}
      </p>
      <div className="flex gap-2">
        {!(first && last) && (
          <>
        <button type="button" onClick={() => onMove(-1)} disabled={first} aria-label={`Move layer ${n} up`} className="size-11 rounded-lg border border-line bg-surface disabled:opacity-30">
          ↑
        </button>
        <button type="button" onClick={() => onMove(1)} disabled={last} aria-label={`Move layer ${n} down`} className="size-11 rounded-lg border border-line bg-surface disabled:opacity-30">
          ↓
        </button>
          </>
        )}
        <button type="button" onClick={onRemove} className="ml-auto min-h-11 rounded-lg border border-line bg-surface px-4 text-sm font-semibold text-danger">
          Remove layer
        </button>
      </div>
    </>
  );

  return (
    <li>
      {/* A <details>, not a conditional: the layer's values live in state either way, and folding loses nothing. */}
      <details open={open} onToggle={(e) => setOpen(e.currentTarget.open)} className="group">
        <summary className="flex cursor-pointer list-none items-center gap-3 px-4 py-3 before:hidden active:bg-tile group-open:bg-active">
          <span aria-hidden className={`w-2.5 shrink-0 self-stretch rounded-full ${wax?.tin ? TIN_BG[wax.tin] : "bg-line"}`} />
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="text-xs text-muted">
              {n}. {ZONE_LABELS[layer.zone]}
              {role ? ` · ${role}` : ""}
              {layer.day && <span className="font-semibold text-link"> · Today&apos;s wax</span>}
            </span>
            <span className="flex min-w-0 flex-wrap items-baseline gap-x-2">
              <span className={`max-w-full truncate font-semibold ${wax || layer.custom_product ? "" : "text-muted"}`}>{waxName}</span>
              {wax?.range && <span className="text-sm">{wax.range}</span>}
            </span>
            {how && <span className="truncate text-sm text-muted">{how}</span>}
          </span>
          <span className="inline-flex min-h-11 min-w-16 shrink-0 items-center justify-center rounded-lg border border-accent bg-surface px-3 text-sm font-semibold text-link">
            <span className="group-open:hidden">Edit</span>
            <span className="hidden group-open:inline">Done</span>
          </span>
        </summary>
        <div className="flex flex-col gap-3 bg-active px-4 pb-4">
      {!suggest && roleBox}
      {adding ? (
        <AddLayerWax
          zone={layer.zone}
          onAdded={(w) => {
            onWaxAdded(w);
            setAdding(false);
            setTyping(false);
            const before = options.waxes.find((x) => x.id === layer.user_product_id);
            onChange({
              user_product_id: w.id,
              custom_product: "",
              method: methodForWax(w) ?? layer.method,
              iron_temp_c: ironForWax(layer.iron_temp_c, before, w),
            });
          }}
          onType={() => {
            setAdding(false);
            setTyping(true);
            onChange({ user_product_id: "" });
          }}
          onCancel={() => setAdding(false)}
        />
      ) : typing ? (
        <label className={label}>
          Wax, by name
        <div className="flex gap-2">
          <input
            value={layer.custom_product}
            onChange={(e) => onChange({ custom_product: e.target.value, user_product_id: "" })}
            className={small}
          />
          <button type="button" onClick={() => setTyping(false)} className="min-h-11 shrink-0 rounded-lg border border-line bg-surface px-3 text-sm">
            Pick
          </button>
        </div>
        </label>
      ) : (
        <label className={label}>
          Wax
        <select
          value={layer.user_product_id}
          onChange={(e) => {
            setSaid(null);
            choose(e.target.value);
          }}
          className={small}
        >
          <option value="">Wax from your box…</option>
          {own.map((w) => (
            <option key={w.id} value={w.id}>
              {[w.label, w.range].filter(Boolean).join(" · ")}
            </option>
          ))}
          {other.length > 0 && (
            <optgroup label="Cleaners and consumables">
              {other.map((w) => (
                <option key={w.id} value={w.id}>
                  {[w.label, w.range].filter(Boolean).join(" · ")}
                </option>
              ))}
            </optgroup>
          )}
        </select>
        </label>
      )}
      {suggest && !adding && !typing && (
        <div className="flex flex-col gap-1">
          <button
            type="button"
            disabled={asking}
            onClick={async () => {
              setAsking(true);
              setSaid(null);
              const r = await suggest(layer);
              if (r.waxId && options.waxes.some((w) => w.id === r.waxId)) choose(r.waxId);
              setSaid(r.note);
              setAsking(false);
            }}
            className="min-h-11 self-start rounded-lg border border-accent bg-surface px-4 text-sm font-semibold text-link active:bg-tile disabled:opacity-60"
          >
            {asking ? "Looking…" : "Suggest"}
          </button>
          {said && (
            <p role="status" className="text-sm">
              {said}
            </p>
          )}
        </div>
      )}
      {/* Find or add a wax that is not in the box (a link, as for skis; not a choice in the list). */}
      {!adding && (
        <button type="button" onClick={() => setAdding(true)} className="-mt-2 inline-flex min-h-11 items-center self-start text-sm text-link underline">
          + Add a wax to the list
        </button>
      )}
      {suggest ? (
        // A shop picks a wax and moves on; the rest is there when it matters. Open while a layer has no role yet.
        <details className="rounded-lg border border-line bg-surface" open={withoutRole || undefined}>
          <summary className="flex min-h-11 cursor-pointer items-center gap-2 px-3 text-sm font-semibold active:bg-tile">Role, method and order</summary>
          <div className="flex flex-col gap-3 p-3 pt-0">
            {roleBox}
            {howBoxes}
          </div>
        </details>
      ) : (
        howBoxes
      )}
        </div>
      </details>
    </li>
  );
}

/** A datetime-local value (the browser's own clock) as a moment, or null while it is incomplete. */
/** "Mon, Dec 7, 9:07 AM" (the reader's own wording, as LocalTime writes it) from a datetime-local value, read as written. */
function whenText(local: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(local);
  if (!m) return "not set";
  const at = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), Number(m[4]), Number(m[5]));
  return at.toLocaleString(undefined, { weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
}

/** "Today", or "Mon, Dec 7": enough for a folded line. */
function dayText(local: string): string {
  if (!local) return "Today";
  const at = new Date(local);
  if (Number.isNaN(at.getTime())) return "no date";
  return at.toDateString() === new Date().toDateString() ? "Today" : at.toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short" });
}

function momentOf(local: string): string | null {
  const t = new Date(local);
  return local && !Number.isNaN(t.getTime()) ? t.toISOString() : null;
}
