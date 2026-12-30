"use client";

import { ALL_SNOW_LABEL, allSnow } from "@/lib/catalogue/all-snow";
import type React from "react";
import { useMemo, useState, useTransition } from "react";
import { ColumnPicker, chosenColumns, useColumns } from "@/components/column-picker";
import { useShowMore } from "@/components/show-more";
import type { ChartPref } from "@/lib/chart/prefs";
import { ALWAYS, SHEET_COLUMNS, sheetOrder } from "@/lib/wax-box/sheet-columns";
import { CATEGORY_GROUPS, CATEGORY_LABELS, FLUORO_LABELS, HUMIDITY_LABELS, SNOW_TYPE_LABELS } from "@/lib/catalogue/labels";
import { FLUORO_STATUSES, HUMIDITY_BANDS, SNOW_TYPES, type FluoroStatus, type HumidityBand, type SnowType } from "@/lib/catalogue/vocab";
import { isIroned } from "@/lib/catalogue/ironed";
import { lacksAny, missing, parseIron, type SheetRow, type WaxDetails } from "@/lib/wax-box/details";
import { saveWaxDetails } from "./actions";

// The wax spreadsheet: one row a wax, the four detail cells editable and saved
// as each changes. Wax stays put while the rest scrolls sideways, as on the
// Skis chart. "Only waxes with gaps" is decided when the page opens, so a row being
// filled in does not vanish under the finger; opening the page again drops it.
// For the same reason a heading sorts once, when tapped: a cell filled in later
// does not move its row until the heading is tapped again. Columns are chosen
// and moved under Columns, and kept on the account, as on the other charts.

const field = "min-h-11 rounded-lg border border-line bg-surface px-2 text-base";
const gap = "bg-active"; // a cell still to fill

const WIDTHS: Record<string, string> = {
  brand: "",
  // Brand slides away on a sideways scroll; the wax's name is what stays (the
  // owner's request: no two lines in one cell).
  wax: "sticky left-0 z-10 min-w-40 max-w-60 bg-surface",
  type: "min-w-32",
  range: "min-w-36",
  iron: "min-w-24",
  snow: "min-w-56",
  humidity: "min-w-48",
  fluoro: "min-w-36",
};

/** The first words of a snow type's label, short enough for a cell. */
const short = (s: SnowType) => SNOW_TYPE_LABELS[s].split(/[,/]/)[0].trim();

export function WaxSheet({ rows, accountPref }: { rows: SheetRow[]; accountPref: ChartPref | null }) {
  const choice = useColumns(SHEET_COLUMNS, "wax.waxDetails", accountPref);
  const columns = chosenColumns(choice, ALWAYS);
  const [sort, setSort] = useState<{ key: string; dir: "asc" | "desc"; place: Map<string, number> } | null>(null);
  // Changes saved since the page opened, so a sort uses what the cells now say, and so does a row drawn again
  // after a sort or a filter put it out of sight.
  const [edits, setEdits] = useState<ReadonlyMap<string, WaxDetails>>(new Map());
  const [group, setGroup] = useState("all");
  const [brand, setBrand] = useState("all");
  const [onlyMissing, setOnlyMissing] = useState(false);
  // Which rows lacked something when the page opened.
  const [lacking] = useState(() => new Set(rows.filter(lacksAny).map((r) => r.id)));

  const brands = useMemo(() => [...new Set(rows.map((r) => r.brand))], [rows]);
  const shown = rows.filter(
    (r) =>
      (group === "all" || (group === "other" ? r.group !== "glide" && r.group !== "grip" : r.group === group)) &&
      (brand === "all" || r.brand === brand) &&
      (!onlyMissing || lacking.has(r.id)),
  );

  // As the page sends them (by brand, then name) until a heading is tapped.
  const sorted = sort ? [...shown].sort((a, b) => (sort.place.get(a.id) ?? 0) - (sort.place.get(b.id) ?? 0)) : shown;
  const { count, more } = useShowMore(sorted.length);
  const sortBy = (key: string, kind: string) => {
    const dir = sort?.key === key ? (sort.dir === "asc" ? "desc" : "asc") : kind === "number" ? "desc" : "asc";
    const ids = sheetOrder(
      rows.map((x) => ({ ...x, ...edits.get(x.id) })),
      key,
      dir,
    );
    setSort({ key, dir, place: new Map(ids.map((id, i) => [id, i])) });
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-3">
        <label className="flex flex-col gap-1 text-sm font-medium">
          Group
          <select value={group} onChange={(e) => setGroup(e.target.value)} className={field}>
            <option value="all">All</option>
            <option value="glide">{CATEGORY_GROUPS.find((g) => g.key === "glide")?.label ?? "Glide"}</option>
            <option value="grip">{CATEGORY_GROUPS.find((g) => g.key === "grip")?.label ?? "Grip"}</option>
            <option value="other">Everything else</option>
          </select>
        </label>
        <label className="flex flex-col gap-1 text-sm font-medium">
          Brand
          <select value={brand} onChange={(e) => setBrand(e.target.value)} className={field}>
            <option value="all">All brands</option>
            {brands.map((b) => (
              <option key={b} value={b}>
                {b}
              </option>
            ))}
          </select>
        </label>
        <label className="flex min-h-11 items-center gap-2 self-end text-sm">
          <input type="checkbox" checked={onlyMissing} onChange={(e) => setOnlyMissing(e.target.checked)} className="size-5" />
          Only waxes with gaps
        </label>
      </div>
      <p className="text-sm text-muted">
        {shown.length} {shown.length === 1 ? "wax" : "waxes"}. A tinted cell is still to fill. Iron is asked only for waxes that
        are ironed. Tap a heading to sort.
      </p>
      <ColumnPicker choice={choice} fixedNote="Brand and Wax stay first." always={ALWAYS} />

      {shown.length === 0 ? (
        <p className="rounded-xl border border-line bg-surface p-4 text-sm">Nothing to show with these choices.</p>
      ) : (
        <div className="relative left-1/2 w-[min(72rem,calc(100vw-2rem))] lg:w-[min(72rem,calc(100vw-16rem))] -translate-x-1/2">
          <div className="overflow-x-auto rounded-xl border border-line bg-surface">
            <table className="w-max min-w-full border-collapse text-sm">
              <thead>
                <tr className="border-b border-line text-left">
                  {columns.map((c) => {
                    const on = sort?.key === c.key;
                    return (
                      <th
                        key={c.key}
                        scope="col"
                        aria-sort={on ? (sort.dir === "asc" ? "ascending" : "descending") : "none"}
                        className={`p-0 font-semibold ${WIDTHS[c.key]}`}
                      >
                        <button
                          type="button"
                          onClick={() => sortBy(c.key, c.kind)}
                          className="flex min-h-11 w-full items-center gap-1 px-3 text-left active:bg-tile"
                        >
                          {c.label}
                          <span aria-hidden className="text-muted">
                            {on ? (sort.dir === "asc" ? "▲" : "▼") : ""}
                          </span>
                        </button>
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody>
                {sorted.slice(0, count).map((r) => (
                  <Row key={r.id} row={{ ...r, ...edits.get(r.id) }} columns={columns.map((c) => c.key)} onSaved={(d) => setEdits((e) => new Map(e).set(r.id, d))} />
                ))}
              </tbody>
            </table>
          </div>
          <div className="mt-3">{more}</div>
        </div>
      )}
    </div>
  );
}

function Row({ row, columns, onSaved }: { row: SheetRow; columns: string[]; onSaved: (d: WaxDetails) => void }) {
  const [d, setD] = useState<WaxDetails>({
    iron_temp_c: row.iron_temp_c,
    snow_types: row.snow_types,
    humidity_bands: row.humidity_bands,
    fluoro_status: row.fluoro_status,
  });
  const [ironText, setIronText] = useState(row.iron_temp_c === null ? "" : String(row.iron_temp_c));
  const [status, setStatus] = useState<{ kind: "saved" | "error"; text: string } | null>(null);
  const [pending, start] = useTransition();
  const ironed = isIroned(row.category, row.form);
  const gaps = missing({ ...row, ...d });

  const save = (next: WaxDetails) => {
    const before = d;
    setD(next);
    setStatus(null);
    start(async () => {
      const res = await saveWaxDetails(row.id, next);
      if (res.error) {
        setD(before);
        setIronText(before.iron_temp_c === null ? "" : String(before.iron_temp_c));
        setStatus({ kind: "error", text: res.error });
      } else {
        onSaved(next);
        setStatus({ kind: "saved", text: "Saved" });
      }
    });
  };

  const saveIron = () => {
    const v = parseIron(ironText);
    if (v === "bad") {
      setStatus({ kind: "error", text: "Iron: a whole number, like 130." });
      return;
    }
    if (v === d.iron_temp_c) return;
    save({ ...d, iron_temp_c: v });
  };

  const toggle = <T extends string>(list: T[], v: T, all: readonly T[]) =>
    list.includes(v) ? list.filter((x) => x !== v) : all.filter((a) => a === v || list.includes(a));

  const cells: Record<string, React.ReactNode> = {
    brand: (
      <td key="brand" className="px-3 py-px whitespace-nowrap">{row.brand}</td>
    ),
    wax: (
      <th key="wax" scope="row" className="sticky left-0 z-10 min-w-40 max-w-60 bg-surface px-3 py-px text-left font-normal">
        <span className="block leading-tight font-medium">{row.name}</span>
        {pending ? (
          <span className="block text-xs text-muted">Saving…</span>
        ) : status ? (
          <span role={status.kind === "error" ? "alert" : undefined} className={`block text-xs ${status.kind === "error" ? "text-danger" : "text-muted"}`}>
            {status.text}
          </span>
        ) : null}
      </th>
    ),
    type: (
      <td key="type" className="px-3 py-px">{CATEGORY_LABELS[row.category as keyof typeof CATEGORY_LABELS] ?? row.category}</td>
    ),
    range: (
      <td key="range" className="px-3 py-px">{row.range ?? <span className="text-muted">–</span>}</td>
    ),
    iron: (
      <td key="iron" className={`px-3 py-px ${gaps.iron ? gap : ""}`}>
        {ironed ? (
          <input
            aria-label={`Iron temperature, ${row.brand} ${row.name}`}
            inputMode="numeric"
            value={ironText}
            onChange={(e) => setIronText(e.target.value)}
            onBlur={saveIron}
            onKeyDown={(e) => {
              if (e.key === "Enter") e.currentTarget.blur();
            }}
            className={`${field} w-20`}
          />
        ) : (
          <span className="text-muted">Not ironed</span>
        )}
      </td>
    ),
    snow: (
      <td key="snow" className={`px-3 py-px ${gaps.snow ? gap : ""}`}>
        <details>
          <summary className="flex min-h-11 cursor-pointer list-none items-center text-link underline">
            {allSnow(d.snow_types) ? ALL_SNOW_LABEL : d.snow_types.length ? d.snow_types.map(short).join(", ") : "Choose…"}
          </summary>
          <div className="flex flex-col">
            {/* One tap for a wax its maker says suits any snow; a second clears all eight. */}
            <label className="flex min-h-11 items-center gap-2 font-medium">
              <input
                type="checkbox"
                checked={allSnow(d.snow_types)}
                onChange={() => save({ ...d, snow_types: allSnow(d.snow_types) ? [] : [...SNOW_TYPES] })}
                className="size-5 shrink-0"
              />
              {ALL_SNOW_LABEL}
            </label>
            {SNOW_TYPES.map((s) => (
              <label key={s} className="flex min-h-11 items-center gap-2">
                <input
                  type="checkbox"
                  checked={d.snow_types.includes(s)}
                  onChange={() => save({ ...d, snow_types: toggle(d.snow_types, s, SNOW_TYPES) })}
                  className="size-5 shrink-0"
                />
                {SNOW_TYPE_LABELS[s]}
              </label>
            ))}
          </div>
        </details>
      </td>
    ),
    humidity: (
      <td key="humidity" className={`px-3 py-px ${gaps.humidity ? gap : ""}`}>
        <div className="flex gap-1">
          {HUMIDITY_BANDS.map((h: HumidityBand) => {
            const on = d.humidity_bands.includes(h);
            return (
              <button
                key={h}
                type="button"
                aria-pressed={on}
                onClick={() => save({ ...d, humidity_bands: toggle(d.humidity_bands, h, HUMIDITY_BANDS) })}
                className={`min-h-11 min-w-14 rounded-lg border px-2 ${on ? "border-accent bg-accent font-semibold text-on-accent" : "border-line bg-surface active:bg-tile"}`}
              >
                {HUMIDITY_LABELS[h]}
              </button>
            );
          })}
        </div>
      </td>
    ),
    fluoro: (
      <td key="fluoro" className={`px-3 py-px ${gaps.fluoro ? gap : ""}`}>
        <select
          aria-label={`Fluoro, ${row.brand} ${row.name}`}
          value={d.fluoro_status}
          onChange={(e) => save({ ...d, fluoro_status: e.target.value as FluoroStatus })}
          className={field}
        >
          {FLUORO_STATUSES.map((f) => (
            <option key={f} value={f}>
              {FLUORO_LABELS[f]}
            </option>
          ))}
        </select>
      </td>
    ),
  };

  return <tr className="border-b border-line align-middle last:border-b-0">{columns.map((k) => cells[k])}</tr>;
}
