"use client";

import { useMemo, useState } from "react";
import { ConfirmDelete } from "@/components/confirm-delete";
import { DataChart } from "@/components/data-chart";
import { SubmitButton } from "@/components/submit-button";
import { textBox } from "@/components/ui";
import type { ChartPref } from "@/lib/chart/prefs";
import { filterCount, matches, NO_FILTERS, OWNER_LABELS, placeChoices, VENUE_SET, venueRow, type ChartVenue, type VenueFilters, type VenueOwner } from "@/lib/venues/chart";
import { hideVenue, removeVenue, setHomeVenue, unhideVenue } from "./actions";

const cellButton = "min-h-11 whitespace-nowrap px-1 text-sm text-link underline active:opacity-70 disabled:opacity-60";

/**
 * Your venues and the shared ones in one chart, drawn as History is. All are
 * on the page already, so a filter works as it is typed or tapped.
 */
export function VenuesChart({ venues, admin, accountPref }: { venues: ChartVenue[]; admin: boolean; accountPref: ChartPref | null }) {
  const [f, setF] = useState<VenueFilters>(NO_FILTERS);
  const byId = useMemo(() => new Map(venues.map((v) => [v.id, v])), [venues]);
  const rows = useMemo(() => venues.filter((v) => matches(v, f)).map(venueRow), [venues, f]);
  const hidden = venues.filter((v) => v.hidden).length;
  const n = filterCount(f);
  const { countries, provinces } = useMemo(() => placeChoices(venues, f.country), [venues, f.country]);
  const flip = (k: VenueOwner) => setF({ ...f, owners: f.owners.includes(k) ? f.owners.filter((o) => o !== k) : [...f.owners, k] });

  return (
    <div className="flex flex-col gap-3">
      <p className="hidden rounded-lg bg-tile px-3 py-2 text-sm portrait:max-sm:block">
        <span aria-hidden>⟲ </span>Turn your phone sideways to see more columns.
      </p>
      <details className="rounded-xl border border-line bg-surface">
        <summary className="flex min-h-11 cursor-pointer items-center gap-2 px-4 font-semibold">
          <span>Filter{n > 0 ? ` (${n})` : ""}</span>
          <span className="text-sm font-normal text-muted" aria-live="polite">
            · {rows.length} {rows.length === 1 ? "venue" : "venues"}
            {hidden > 0 && n === 0 ? `, ${hidden} hidden` : ""}
          </span>
          {n > 0 && (
            <button
              type="button"
              onClick={(e) => {
                e.preventDefault(); // Clearing must not open or shut the fold it sits on.
                setF(NO_FILTERS);
              }}
              className="ml-auto min-h-11 px-1 text-sm font-normal text-link underline"
            >
              Clear
            </button>
          )}
        </summary>
        <div className="grid gap-4 px-4 pb-4 sm:grid-cols-2">
          <label className="flex flex-col gap-1 text-sm font-semibold">
            Name or area
            <input type="search" value={f.text} onChange={(e) => setF({ ...f, text: e.target.value })} className={`${textBox} font-normal`} />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <Pick label="Country" value={f.country} choices={countries} onPick={(country) => setF({ ...f, country, province: "" })} />
            <Pick label="Region" value={f.province} choices={provinces} onPick={(province) => setF({ ...f, province })} />
          </div>
          <fieldset>
            <legend className="text-sm font-semibold">Whose</legend>
            {(Object.keys(OWNER_LABELS) as VenueOwner[]).map((k) => (
              <label key={k} className="flex min-h-11 cursor-pointer items-center gap-2 text-sm active:bg-tile">
                <input type="checkbox" checked={f.owners.includes(k)} onChange={() => flip(k)} className="size-5" />
                {OWNER_LABELS[k]}
              </label>
            ))}
          </fieldset>
        </div>
      </details>
      <DataChart
        set={VENUE_SET}
        storeKey="wax.venuesChart"
        rows={rows}
        initialSort={{ key: "name", dir: "asc" }}
        fixedNote="Venue stays first."
        widths={{
          name: "min-w-36 max-w-44 break-words", region: "min-w-36 max-w-44 break-words", country: "min-w-20 max-w-28 break-words", province: "min-w-20 max-w-32 break-words", height: "min-w-20 whitespace-nowrap",
          sessions: "min-w-20 max-w-24", home: "min-w-28 whitespace-nowrap", owner: "min-w-20", remove: "min-w-32 whitespace-nowrap", position: "min-w-36 whitespace-nowrap",
        }}
        stickyClass={(key) => (key === "name" ? "sticky left-0 z-10" : "")}
        renderCell={(key, _cell, r) => {
          const v = byId.get(r.id);
          if (!v) return undefined;
          // Pulled up by the button's own padding, so its words sit on the row's line.
          if (key === "home") return v.home || v.hidden ? <Home v={v} /> : <div className="-my-3"><Home v={v} /></div>;
          return key === "remove" ? <div className="-my-3"><Remove v={v} admin={admin} /></div> : undefined;
        }}
        accountPref={accountPref}
      />
      {rows.length === 0 && n > 0 && <p className="rounded-xl border border-line bg-surface p-4 text-sm">No venues match. Clear the filter to see them all.</p>}
    </div>
  );
}

function Pick({ label, value, choices, onPick }: { label: string; value: string; choices: string[]; onPick: (v: string) => void }) {
  return (
    <label className="flex min-w-0 flex-col gap-1 text-sm font-semibold">
      {label}
      <select value={value} onChange={(e) => onPick(e.target.value)} className={`${textBox} font-normal`}>
        <option value="">Any</option>
        {choices.map((c) => (
          <option key={c}>{c}</option>
        ))}
      </select>
    </label>
  );
}

/** Which venue Today starts on. A hidden one must be shown again first. */
function Home({ v }: { v: ChartVenue }) {
  if (v.home) return <span className="font-semibold">✓ Home</span>;
  if (v.hidden) return "–";
  return (
    <form action={setHomeVenue.bind(null, v.id)}>
      <SubmitButton pendingLabel="Saving…" aria-label={`Make ${v.name} home`} className={cellButton}>
        Make home
      </SubmitButton>
    </form>
  );
}

/**
 * Your own venue is deleted, in two taps; sessions there keep its name. A
 * shared one is only hidden from your lists, except by the admin, who can
 * delete one added by mistake.
 */
function Remove({ v, admin }: { v: ChartVenue; admin: boolean }) {
  if (v.hidden) {
    return (
      <form action={unhideVenue.bind(null, v.id)}>
        <SubmitButton pendingLabel="Showing…" aria-label={`Show ${v.name} again`} className={cellButton}>
          Show again
        </SubmitButton>
      </form>
    );
  }
  if (v.user_id || admin) return <ConfirmDelete action={removeVenue.bind(null, v.id, "keep")} label={v.name} />;
  return (
    <form action={hideVenue.bind(null, v.id)}>
      <SubmitButton pendingLabel="Hiding…" aria-label={`Hide ${v.name}`} className={cellButton}>
        Hide
      </SubmitButton>
    </form>
  );
}
