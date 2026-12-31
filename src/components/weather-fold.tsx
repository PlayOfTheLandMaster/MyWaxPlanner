import type { ForecastWindow } from "@/lib/weather/forecast";
import { SKY_ICONS, SKY_LABELS } from "@/lib/history/vocab";
import { TINS, TIN_JOINS, tinFor, type WaxTin } from "@/lib/weather/tin";
import { ForecastCard } from "@/components/forecast-card";
import { fold, foldHead } from "@/components/fold";

const signed = (n: number) => `${n > 0 ? "+" : ""}${n}`.replace("-", "−");

// Written out in full: Tailwind only builds a class it finds as written.
/** A wax's colour; "all" is white, or near black in the light look, where white would not show. */
export const TIN_BG: Record<WaxTin, string> = {
  all: "bg-ink",
  green: "bg-tin-green",
  blue: "bg-tin-blue",
  violet: "bg-tin-violet",
  red: "bg-tin-red",
  yellow: "bg-tin-yellow",
};
/** The same as an edge. Whole class names, as Tailwind reads the source. */
export const TIN_EDGE: Record<WaxTin, string> = {
  all: "border-ink",
  green: "border-tin-green",
  blue: "border-tin-blue",
  violet: "border-tin-violet",
  red: "border-tin-red",
  yellow: "border-tin-yellow",
};

/**
 * The weather as one folded heading, opening on the full forecast. Today and
 * Plan a wax session both use it, so it looks the same. The air temperature is
 * the biggest thing on Today (the owner's design pick), with the wax-tin band
 * under it; the venue's name wraps rather than being cut off. In a panel,
 * `className=""` drops its own frame.
 */
export function WeatherFold({
  w,
  compact = false,
  className = fold,
  venue = true,
}: {
  w: ForecastWindow;
  compact?: boolean;
  className?: string;
  /** False under Today's Location row, which already names it. */
  venue?: boolean;
}) {
  return (
    <details className={className}>
      <summary className={`${foldHead} py-4`}>
        <span className="flex min-w-0 flex-1 flex-col gap-4">
          <span className="flex items-end justify-between gap-3">
            <span className="font-display whitespace-nowrap text-6xl leading-none font-semibold tabular-nums">
              {signed(w.air_temp_c)}
              <span className="ml-1 text-2xl font-medium text-muted">°C</span>
            </span>
            {venue ? (
              <span className="min-w-0 text-right">
                <span className="block font-semibold">{w.venue.name}</span>
                <span className="block text-sm text-muted">
                  <span aria-hidden>{SKY_ICONS[w.sky]} </span>
                  Air · {SKY_LABELS[w.sky]}
                </span>
              </span>
            ) : (
              <span className="min-w-0 text-right">
                <span className="block font-semibold">
                  <span aria-hidden>{SKY_ICONS[w.sky]} </span>
                  {SKY_LABELS[w.sky]}
                </span>
                <span className="block text-sm text-muted">Air temperature</span>
              </span>
            )}
          </span>
          <TinBand c={w.air_temp_c} />
        </span>
      </summary>
      <ForecastCard w={w} compact={compact} bare />
    </details>
  );
}

/** The wax-tin colours, coldest to warmest, with a marker at the temperature. A picture of the number above it, so hidden from screen readers. */
export function TinBand({ c }: { c: number }) {
  const { at } = tinFor(c);
  return (
    <span aria-hidden className="relative block pt-1">
      <span className="flex h-2 overflow-hidden rounded-full">
        {TINS.map((t) => (
          <span key={t} className={`flex-1 ${TIN_BG[t]}`} />
        ))}
      </span>
      <span
        className="absolute top-2 size-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-4 border-ink bg-surface"
        style={{ left: `${at}%` }}
      />
      <span className="font-display relative mt-2 block h-4 text-sm text-muted tabular-nums">
        {TIN_JOINS.map((j, i) => (
          <span key={j} className="absolute -translate-x-1/2" style={{ left: `${(i + 1) * 20}%` }}>
            {signed(j)}
          </span>
        ))}
      </span>
    </span>
  );
}
