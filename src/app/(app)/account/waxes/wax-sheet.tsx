"use client";

import { ALL_SNOW_LABEL, allSnow } from "@/lib/catalogue/all-snow";
import { useMemo, useState, useTransition } from "react";
import { CATEGORY_GROUPS, CATEGORY_LABELS, FLUORO_LABELS, HUMIDITY_LABELS, SNOW_TYPE_LABELS } from "@/lib/catalogue/labels";
import { FLUORO_STATUSES, HUMIDITY_BANDS, SNOW_TYPES, type FluoroStatus, type HumidityBand, type SnowType } from "@/lib/catalogue/vocab";
import { isIroned } from "@/lib/catalogue/ironed";
import { lacksAny, missing, parseIron, type SheetRow, type WaxDetails } from "@/lib/wax-box/details";
import { saveWaxDetails } from "./actions";

// The wax spreadsheet: one row a wax, the four detail cells editable and saved
// as each changes. Wax stays put while the rest scrolls sideways, as on the
// Skis chart. "Only missing" is decided when the page opens, so a row being
// filled in does not vanish under the finger; opening the page again drops it.

const field = "min-h-11 rounded-lg border border-line bg-surface px-2 text-base";
const gap = "bg-active"; // a cell still to fill

/** The first words of a snow type's label, short enough for a cell. */
const short = (s: SnowType) => SNOW_TYPE_LABELS[s].split(/[,/]/)[0].trim();

export function WaxSheet({ rows }: { rows: SheetRow[] }) {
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
          Only missing
        </label>
      </div>
      <p className="text-sm text-muted">
        {shown.length} {shown.length === 1 ? "wax" : "waxes"}. A tinted cell is still to fill. Iron is asked only for waxes that
        are ironed.
      </p>

      {shown.length === 0 ? (
        <p className="rounded-xl border border-line bg-surface p-4 text-sm">Nothing to show with these choices.</p>
      ) : (
        <div className="relative left-1/2 w-[min(72rem,calc(100vw-2rem))] lg:w-[min(72rem,calc(100vw-16rem))] -translate-x-1/2">
          <div className="overflow-x-auto rounded-xl border border-line bg-surface">
            <table className="w-max min-w-full border-collapse text-sm">
              <thead>
                <tr className="border-b border-line text-left">
                  <th className="px-3 py-2 font-semibold">Brand</th>
                  <th className="sticky left-0 z-10 min-w-40 max-w-60 bg-surface px-3 py-2 font-semibold">Wax</th>
                  <th className="min-w-32 px-3 py-2 font-semibold">Type</th>
                  <th className="min-w-36 px-3 py-2 font-semibold">Range</th>
                  <th className="min-w-24 px-3 py-2 font-semibold">Iron °C</th>
                  <th className="min-w-56 px-3 py-2 font-semibold">Snow types</th>
                  <th className="min-w-48 px-3 py-2 font-semibold">Snow humidity</th>
                  <th className="min-w-36 px-3 py-2 font-semibold">Fluoro</th>
                </tr>
              </thead>
              <tbody>
                {shown.map((r) => (
                  <Row key={r.id} row={r} />
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

function Row({ row }: { row: SheetRow }) {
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
      } else setStatus({ kind: "saved", text: "Saved" });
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

  return (
    <tr className="border-b border-line align-middle last:border-b-0">
      {/* Brand slides away on a sideways scroll; the wax's name is what stays (the owner's request: no two lines in one cell). */}
      <td className="px-3 py-px whitespace-nowrap">{row.brand}</td>
      <th scope="row" className="sticky left-0 z-10 min-w-40 max-w-60 bg-surface px-3 py-px text-left font-normal">
        <span className="block leading-tight font-medium">{row.name}</span>
        {pending ? (
          <span className="block text-xs text-muted">Saving…</span>
        ) : status ? (
          <span role={status.kind === "error" ? "alert" : undefined} className={`block text-xs ${status.kind === "error" ? "text-danger" : "text-muted"}`}>
            {status.text}
          </span>
        ) : null}
      </th>
      <td className="px-3 py-px">{CATEGORY_LABELS[row.category as keyof typeof CATEGORY_LABELS] ?? row.category}</td>
      <td className="px-3 py-px">{row.range ?? <span className="text-muted">–</span>}</td>
      <td className={`px-3 py-px ${gaps.iron ? gap : ""}`}>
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
      <td className={`px-3 py-px ${gaps.snow ? gap : ""}`}>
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
      <td className={`px-3 py-px ${gaps.humidity ? gap : ""}`}>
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
      <td className={`px-3 py-px ${gaps.fluoro ? gap : ""}`}>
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
    </tr>
  );
}
