import { tempDomain, type WaxSpread, type Zone } from "@/lib/history/insights";
import { temp } from "@/lib/history/share";

/**
 * The rating key, and a filter: a tap on a rating shows only the sessions with
 * that rating, a second tap (or Show all) shows them all again (the owner's request).
 */
export function Legend({ only, onPick, label = "Rating" }: { only: number | null; onPick: (n: number | null) => void; label?: string }) {
  return (
    <div className="flex flex-wrap items-center gap-x-1 text-sm text-muted">
      <span className="pr-1">{label}</span>
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          aria-pressed={only === n}
          onClick={() => onPick(only === n ? null : n)}
          className={`inline-flex min-h-11 min-w-11 items-center justify-center gap-1 rounded-full px-2 active:bg-tile ${
            only === n ? "bg-tile font-semibold text-ink" : only === null ? "" : "opacity-40"
          }`}
        >
          <svg aria-hidden width="14" height="14" viewBox="0 0 14 14">
            <circle cx="7" cy="7" r="6" style={{ fill: `var(--rate-${n})` }} />
          </svg>
          {n}
        </button>
      ))}
      {only !== null && (
        <button type="button" onClick={() => onPick(null)} className="inline-flex min-h-11 items-center px-2 text-accent underline active:opacity-70">
          Show all
        </button>
      )}
    </div>
  );
}

/**
 * A strip per wax: snow temperature left (cold) to right (warm), one dot per
 * session, coloured by its rating and carrying its number. Dots that land on the same temperature
 * are lifted apart so none hides another. Each dot carries a tooltip.
 */
export function SpreadChart({ spread, zone, only = null }: { spread: WaxSpread[]; zone: Zone; only?: number | null }) {
  // The scale comes from every session, so picking a rating never moves it.
  const [lo, hi] = tempDomain(spread);
  const shown = spread
    .map((w) => ({ ...w, points: only === null ? w.points : w.points.filter((p) => p.rating === only) }))
    .filter((w) => w.points.length > 0);
  const total = (name: string) => spread.find((w) => w.name === name)?.points.length ?? 0;
  const W = 360;
  const PAD = 10;
  const SCALE = 14;
  const x = (t: number) => PAD + ((t - lo) / (hi - lo)) * (W - 2 * PAD);
  const step = hi - lo > 20 ? 5 : 2;
  const ticks: number[] = [];
  for (let t = Math.ceil(lo / step) * step; t <= hi; t += step) ticks.push(t);

  return (
    // A track per wax, separated by a hairline: the old per-row gridlines broke at
    // every wax name and read as dashes. The rating is written in its dot, not
    // left to a shade of blue, where 4 and 5 looked alike (the owner's "messy").
    <figure className="flex flex-col rounded-xl border border-line bg-surface px-3 pt-1 pb-3">
      {shown.length === 0 && <p className="py-3 text-sm text-muted">No sessions rated {only}.</p>}
      <div className="flex flex-col divide-y divide-line">
        {shown.map((w) => {
          // Lift dots that share a temperature (to the half degree) into rows.
          const seen = new Map<number, number>();
          const placed = w.points.map((pt) => {
            const k = Math.round(pt.temp * 2);
            const n = seen.get(k) ?? 0;
            seen.set(k, n + 1);
            return { ...pt, lift: n };
          });
          const rows = Math.max(1, ...placed.map((p) => p.lift + 1));
          // The track sits just under the name; each lifted dot adds a 20-unit row above it,
          // and the temperature scale sits under the track (the owner's request: one scale
          // under the whole chart was too far from the waxes at the top).
          const H = 24 + (rows - 1) * 20 + SCALE;
          const base = H - 12 - SCALE;
          return (
            <div key={w.name} className="flex flex-col gap-0.5 py-2">
              <p className="flex justify-between gap-2 text-sm">
                <span className="min-w-0 truncate font-medium">{w.name}</span>
                <span className="shrink-0 text-muted tabular-nums">
                  {only === null
                    ? `${w.points.length} ${w.points.length === 1 ? "session" : "sessions"} · avg ${w.average}`
                    : `${w.points.length} of ${total(w.name)} · avg ${w.average}`}
                </span>
              </p>
              <svg
                viewBox={`0 0 ${W} ${H}`}
                className="w-full"
                role="img"
                aria-label={`${w.name}: ${w.points.map((p) => `${temp(p.temp)} rated ${p.rating}`).join(", ")}`}
              >
                {/* The track, with a short tick at each temperature mark; 0 °C a little taller. */}
                <line x1={PAD} x2={W - PAD} y1={base} y2={base} style={{ stroke: "var(--line)" }} strokeWidth={2} strokeLinecap="round" />
                {ticks.map((t) => (
                  <line
                    key={t}
                    x1={x(t)}
                    x2={x(t)}
                    y1={base - (t === 0 ? 7 : 4)}
                    y2={base + (t === 0 ? 7 : 4)}
                    style={{ stroke: t === 0 ? "var(--muted)" : "var(--line)" }}
                    strokeWidth={t === 0 ? 2 : 1.5}
                  />
                ))}
                {placed.map((pt) => (
                  <g key={pt.session}>
                    <circle cx={x(pt.temp)} cy={base - pt.lift * 20} r={8.5} style={{ fill: `var(--rate-${pt.rating})`, stroke: "var(--surface)" }} strokeWidth={2} />
                    <text
                      x={x(pt.temp)}
                      y={base - pt.lift * 20 + 3.5}
                      textAnchor="middle"
                      fontSize={10}
                      fontWeight={700}
                      // Light dots (1–2) take dark figures; darker ones, light.
                      style={{ fill: pt.rating >= 3 ? "var(--surface)" : "var(--ink)" }}
                    >
                      {pt.rating}
                    </text>
                    <title>{`${w.name}: snow ${temp(pt.temp)}, ${zone} ${pt.rating}/5`}</title>
                  </g>
                ))}
                {ticks.map((t) => (
                  <text
                    key={`l${t}`}
                    x={x(t)}
                    y={base + 20}
                    textAnchor="middle"
                    fontSize={11}
                    aria-hidden
                    style={{ fill: t === 0 ? "var(--ink)" : "var(--muted)" }}
                  >
                    {t === 0 ? "0 °C" : temp(t).replace(" °C", "°")}
                  </text>
                ))}
              </svg>
            </div>
          );
        })}
      </div>
      <figcaption className="flex justify-between text-xs text-muted">
        <span>← colder</span>
        <span>warmer →</span>
      </figcaption>
    </figure>
  );
}
