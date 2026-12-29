import { formatRange } from "@/lib/catalogue/labels";
import type { TemperatureBasis } from "@/lib/catalogue/vocab";

type Ranged = {
  published_temp_min_c: number | null;
  published_temp_max_c: number | null;
  temp_min_c: number | null;
  temp_max_c: number | null;
  old_published_temp_min_c?: number | null;
  old_published_temp_max_c?: number | null;
  old_temp_min_c?: number | null;
  old_temp_max_c?: number | null;
  brand: { temperature_basis: TemperatureBasis };
  snow_range_is_yours?: boolean;
};

/**
 * The temperature line for a wax. Suggestions match the printed air range with
 * the forecast's air temperature, and a snow range with a measured snow
 * temperature (temperatureBasis in lib/recommend/engine.ts), so each is shown
 * and named: "−2 to −8 °C air", "−3 to −7 °C snow", or both.
 */
export function rangeText(p: Ranged): string | null {
  const first = firstRangeText(p);
  const old = oldRangeText(p);
  if (!old) return first;
  // Two ranges: say which snow each is for.
  return `${first ? `New snow ${first}` : "New snow: no range"} · Old snow ${old}`;
}

/** The old-snow range's text, or null when the wax has none. */
export function oldRangeText(p: Ranged): string | null {
  return both(
    p.brand.temperature_basis === "air" ? formatRange(p.old_published_temp_min_c ?? null, p.old_published_temp_max_c ?? null) : null,
    formatRange(p.old_temp_min_c ?? null, p.old_temp_max_c ?? null),
    false,
  );
}

function firstRangeText(p: Ranged): string | null {
  return both(
    // A snow-rated brand's printed range is its snow range, so only an air-rated label adds an air range.
    p.brand.temperature_basis === "air" ? formatRange(p.published_temp_min_c, p.published_temp_max_c) : null,
    formatRange(p.temp_min_c, p.temp_max_c),
    !!p.snow_range_is_yours,
  );
}

function both(air: string | null, snow: string | null, yours: boolean): string | null {
  // "−2 to −8 °C air", but "−12 °C and colder, air": "colder air" reads as one thing.
  const of = (range: string, what: string) => `${range}${range.endsWith("C") ? "" : ","} ${what}`;
  const snowText = snow ? `${of(snow, "snow")}${yours ? " (your range)" : ""}` : null;
  if (air && snowText) return `${of(air, "air")} · ${snowText}`;
  return air ? of(air, "air") : snowText;
}
