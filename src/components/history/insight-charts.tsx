import type { ReactNode } from "react";
import { fold, foldHead } from "@/components/fold";
import type { Zone } from "@/lib/history/insights";
import {
  seasons,
  type DayPoint,
  type ForecastCheck,
  type KickMiss,
  type PaceGlide,
  type PairPoints,
  type SkinOrWax,
  type WaxRange,
} from "@/lib/history/insight-charts";
import { paceInput } from "@/lib/history/pace";

// The Insights charts (insight-charts.ts has the sums). Plain SVG drawn on the
// server, like SpreadChart: a viewBox 360 wide, scaled to the card. Series
// colours are the --series tokens, ratings the --rate ramp; every chart has a
// key in words, so no colour has to be read alone.

const W = 360;
const SERIES = ["var(--series-1)", "var(--series-2)", "var(--series-3)"];
const deg = (t: number) => `${t > 0 ? "+" : t < 0 ? "−" : ""}${Math.abs(t)}°`;

/** A chart in a fold, closed until tapped (the owner's call, 19 December 2026). */
export function InsightFold({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <details className={`${fold} group`}>
      <summary className={`${foldHead} list-none`}>
        <h2 id={id} className="min-w-0 flex-1 text-lg font-semibold">
          {title}
        </h2>
        <span className="shrink-0 text-sm text-link underline group-open:hidden">Show</span>
        <span className="hidden shrink-0 text-sm text-link underline group-open:inline">Hide</span>
      </summary>
      <div className="flex flex-col gap-3 px-4 pb-4">{children}</div>
    </details>
  );
}

export function Intro({ children }: { children: ReactNode }) {
  return <p className="text-sm text-muted">{children}</p>;
}

/** The one line under a chart that says what it found. */
export function Finding({ children }: { children: ReactNode }) {
  return <p className="text-sm">{children}</p>;
}

export function Key({ items }: { items: { label: string; color: string }[] }) {
  return (
    <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted">
      {items.map((i) => (
        <span key={i.label} className="inline-flex items-center gap-1.5">
          <svg aria-hidden width="12" height="12" viewBox="0 0 12 12">
            <circle cx="6" cy="6" r="5" style={{ fill: i.color }} />
          </svg>
          {i.label}
        </span>
      ))}
    </p>
  );
}

export function venueColour(venues: string[], venue: string | null): string {
  const i = venue ? venues.indexOf(venue) : -1;
  return i >= 0 ? SERIES[i] : "var(--muted)";
}

function ticks(lo: number, hi: number, step: number): number[] {
  const out: number[] = [];
  for (let t = Math.ceil(lo / step) * step; t <= hi + 1e-9; t += step) out.push(Math.round(t * 10) / 10);
  return out;
}

/** A small, stable spread for dots that share a value (no randomness on the server). */
function jitter(key: string, size: number): number {
  let h = 0;
  for (const c of key) h = (h * 31 + c.charCodeAt(0)) | 0;
  return ((((h % 1000) + 1000) % 1000) / 1000 - 0.5) * size;
}

type Frame = { x: (v: number) => number; y: (v: number) => number; left: number; right: number; top: number; bottom: number };

/** Axes and gridlines; the chart draws its marks inside with the frame's scales. */
function Plot({
  x: [x0, x1],
  y: [y0, y1],
  xTicks,
  yTicks,
  xLabel,
  yFormat = (v) => deg(v),
  xFormat = (v) => deg(v),
  height = 220,
  left = 38,
  label,
  invertY = false,
  children,
}: {
  x: [number, number];
  y: [number, number];
  xTicks: number[];
  yTicks: number[];
  xLabel: string;
  yFormat?: (v: number) => string;
  xFormat?: (v: number) => string;
  height?: number;
  /** Room on the left for the y labels. */
  left?: number;
  label: string;
  invertY?: boolean;
  children: (f: Frame) => ReactNode;
}) {
  const f: Frame = { left, right: W - 8, top: 8, bottom: height - 34, x: () => 0, y: () => 0 };
  f.x = (v) => f.left + ((v - x0) / (x1 - x0)) * (f.right - f.left);
  f.y = (v) => (invertY ? f.top + ((v - y0) / (y1 - y0)) * (f.bottom - f.top) : f.bottom - ((v - y0) / (y1 - y0)) * (f.bottom - f.top));
  return (
    <svg viewBox={`0 0 ${W} ${height}`} className="w-full" role="img" aria-label={label}>
      {yTicks.map((t) => (
        <g key={`y${t}`}>
          <line
            x1={f.left}
            x2={f.right}
            y1={f.y(t)}
            y2={f.y(t)}
            style={{ stroke: "var(--line)" }}
            strokeWidth={t === 0 && !invertY ? 1.5 : 1}
          />
          <text x={f.left - 5} y={f.y(t) + 3.5} textAnchor="end" fontSize={10} style={{ fill: "var(--muted)" }}>
            {yFormat(t)}
          </text>
        </g>
      ))}
      {xTicks.map((t) => (
        <text key={`x${t}`} x={f.x(t)} y={f.bottom + 14} textAnchor="middle" fontSize={10} style={{ fill: "var(--muted)" }}>
          {xFormat(t)}
        </text>
      ))}
      <text x={(f.left + f.right) / 2} y={height - 4} textAnchor="middle" fontSize={10} style={{ fill: "var(--muted)" }}>
        {xLabel}
      </text>
      {children(f)}
    </svg>
  );
}

function Dot({ cx, cy, color, title }: { cx: number; cy: number; color: string; title: string }) {
  return (
    <circle cx={cx} cy={cy} r={4.5} style={{ fill: color, stroke: "var(--surface)" }} strokeWidth={1.5}>
      <title>{title}</title>
    </circle>
  );
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const dayLabel = (iso: string) => `${Number(iso.slice(8, 10))} ${MONTHS[Number(iso.slice(5, 7)) - 1]} ${iso.slice(0, 4)}`;

/** The season at a glance: the air on each day skied, seasons side by side with the summers cut out. */
export function SeasonChart({ days, venues }: { days: DayPoint[]; venues: string[] }) {
  const parts = seasons(days);
  const span = (p: DayPoint[]) => Math.max(14, (Date.parse(p.at(-1)!.date) - Date.parse(p[0].date)) / 86_400_000);
  const total = parts.reduce((n, p) => n + span(p), 0);
  const gap = total * 0.06;
  // Position along the cut time line, in days.
  const offsets = parts.map((_, i) => parts.slice(0, i).reduce((n, p) => n + span(p) + gap, 0));
  const pos = (d: DayPoint, i: number) => offsets[i] + (Date.parse(d.date) - Date.parse(parts[i][0].date)) / 86_400_000;
  const airs = days.map((d) => d.air);
  const lo = Math.floor(Math.min(...airs, -5) / 5) * 5;
  const hi = Math.ceil(Math.max(...airs, 5) / 5) * 5;
  // A label on the first of each month inside a season.
  const months: { at: number; season: number; text: string }[] = [];
  parts.forEach((p, i) => {
    const first = new Date(p[0].date + "T00:00:00Z");
    const end = Date.parse(p.at(-1)!.date);
    for (
      let m = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 1));
      m.getTime() <= end;
      m.setUTCMonth(m.getUTCMonth() + 1)
    ) {
      const firstOfSeason = !months.some((x) => x.season === i);
      months.push({
        at: offsets[i] + (m.getTime() - Date.parse(p[0].date)) / 86_400_000,
        season: i,
        // The first month of each season carries its year, so two Decembers are told apart.
        text: `${MONTHS[m.getUTCMonth()]}${firstOfSeason ? ` ’${String(m.getUTCFullYear()).slice(2)}` : ""}`,
      });
    }
  });
  const width = offsets.at(-1)! + span(parts.at(-1)!);
  return (
    <Plot
      x={[-2, width + 2]}
      y={[lo, hi]}
      xTicks={[]}
      yTicks={ticks(lo, hi, 5)}
      xLabel="Days skied, summers cut out"
      label={`The air temperature on ${days.length} days skied, from ${lo} to ${hi} degrees`}
    >
      {(f) => (
        <>
          {parts.slice(1).map((_, i) => (
            <rect
              key={i}
              x={f.x(offsets[i + 1] - gap * 0.8)}
              width={f.x(gap * 0.6) - f.x(0)}
              y={f.top}
              height={f.bottom - f.top}
              style={{ fill: "var(--tile)" }}
            />
          ))}
          {months.map((m) => (
            <text key={`${m.at}`} x={f.x(m.at)} y={f.bottom + 14} textAnchor="middle" fontSize={10} style={{ fill: "var(--muted)" }}>
              {m.text}
            </text>
          ))}
          {parts.flatMap((p, i) =>
            p.map((d) => (
              <Dot
                key={d.session}
                cx={f.x(pos(d, i))}
                cy={f.y(d.air)}
                color={venueColour(venues, d.venue)}
                title={`${dayLabel(d.date)}: ${deg(d.air)}C${d.venue ? `, ${d.venue}` : ""}`}
              />
            )),
          )}
        </>
      )}
    </Plot>
  );
}

/** Glide rating against the air, a colour per skate pair, with each pair's 3-degree averages joined. */
export function SkatePairsChart({ pairs }: { pairs: PairPoints[] }) {
  const airs = pairs.flatMap((p) => p.points.map((q) => q.air));
  const lo = Math.floor(Math.min(...airs) / 3) * 3;
  const hi = Math.ceil(Math.max(...airs) / 3) * 3;
  return (
    <Plot
      x={[lo, hi]}
      y={[0.5, 5.5]}
      xTicks={ticks(lo, hi, hi - lo > 18 ? 6 : 3)}
      yTicks={[1, 2, 3, 4, 5]}
      yFormat={(v) => String(v)}
      xLabel="Air temperature on the day (°C)"
      label={`Glide rating against air temperature for ${pairs.map((p) => p.ski).join(" and ")}`}
    >
      {(f) => (
        <>
          {pairs.map((p, i) => (
            <polyline
              key={`l${p.ski}`}
              points={p.bands
                .filter((b) => b.days >= 2)
                .map((b) => `${f.x(b.from + 1.5)},${f.y(b.average)}`)
                .join(" ")}
              fill="none"
              style={{ stroke: SERIES[i] }}
              strokeWidth={2}
            />
          ))}
          {pairs.flatMap((p, i) =>
            p.points.map((q) => (
              <Dot
                key={q.session}
                cx={f.x(q.air)}
                cy={f.y(q.rating + jitter(q.session, 0.35))}
                color={SERIES[i]}
                title={`${p.ski}: ${deg(q.air)}C, glide ${q.rating}/5`}
              />
            )),
          )}
        </>
      )}
    </Plot>
  );
}

/** A row per wax: its printed range as a pale bar, the days it was used as dots coloured by rating. */
export function WaxRangeChart({ waxes, zone, only = null }: { waxes: WaxRange[]; zone: Zone; only?: number | null }) {
  // The scale is worked out from every day, so picking a rating never moves it.
  const all = waxes.flatMap((w) => [...w.points.map((p) => p.air), ...(w.range ?? [])]);
  const lo = Math.floor(Math.min(...all) / 5) * 5;
  const hi = Math.ceil(Math.max(...all) / 5) * 5;
  const PAD = 10;
  const x = (t: number) => PAD + ((Math.max(lo, Math.min(hi, t)) - lo) / (hi - lo)) * (W - 2 * PAD);
  const tks = ticks(lo, hi, hi - lo > 25 ? 10 : 5);
  const shown = waxes
    .map((w) => ({ ...w, points: only === null ? w.points : w.points.filter((p) => p.rating === only) }))
    .filter((w) => w.points.length > 0);
  return (
    <figure className="flex flex-col">
      {shown.length === 0 && <p className="py-3 text-sm text-muted">No days rated {only}.</p>}
      <div className="flex flex-col divide-y divide-line">
        {shown.map((w) => (
          <div key={w.name} className="flex flex-col py-1.5">
            <p className="flex justify-between gap-2 text-sm">
              <span className="min-w-0 truncate font-medium">{w.name}</span>
              <span className="shrink-0 text-muted tabular-nums">
                {w.range ? `${deg(w.range[1])} to ${deg(w.range[0])}` : "no printed range"}
              </span>
            </p>
            {/* The scale is under each wax (the owner's request), not once under the
                whole chart, where it was far from the waxes at the top. */}
            <svg
              viewBox={`0 0 ${W} 34`}
              className="w-full"
              role="img"
              aria-label={`${w.name}: ${w.points.map((p) => `${deg(p.air)} rated ${p.rating}`).join(", ")}`}
            >
              {w.range && (
                <rect
                  x={x(w.range[0])}
                  width={Math.max(2, x(w.range[1]) - x(w.range[0]))}
                  y={4}
                  height={12}
                  rx={3}
                  style={{ fill: "var(--tile)" }}
                />
              )}
              {tks.map((t) => (
                <line key={t} x1={x(t)} x2={x(t)} y1={2} y2={18} style={{ stroke: "var(--line)" }} strokeWidth={t === 0 ? 1.5 : 0.75} />
              ))}
              {w.points.map((p) => (
                <circle
                  key={p.session}
                  cx={x(p.air)}
                  cy={10 + jitter(p.session, 6)}
                  r={4.5}
                  style={{ fill: `var(--rate-${p.rating})`, stroke: "var(--surface)" }}
                  strokeWidth={1.5}
                >
                  <title>{`${w.name}: air ${deg(p.air)}C, ${zone} ${p.rating}/5`}</title>
                </circle>
              ))}
              {tks.map((t) => (
                <text key={`l${t}`} x={x(t)} y={30} textAnchor="middle" fontSize={10} aria-hidden style={{ fill: "var(--muted)" }}>
                  {deg(t)}
                </text>
              ))}
            </svg>
          </div>
        ))}
      </div>
      <figcaption className="text-center text-xs text-muted">Air temperature on the day (°C)</figcaption>
    </figure>
  );
}

export const KICK_KEY = [
  { feel: "icing", label: "Iced", color: SERIES[0] },
  { feel: "good", label: "Held well", color: SERIES[2] },
  { feel: "slipping", label: "Slipped", color: SERIES[1] },
] as const;

/** How far the air was from the kick wax's printed range, a lane per kick feel. */
export function KickChart({ misses }: { misses: KickMiss[] }) {
  const far = Math.max(4, ...misses.map((m) => Math.ceil(Math.abs(m.offset))));
  const lane = (feel: KickMiss["feel"]) => KICK_KEY.findIndex((k) => k.feel === feel);
  return (
    <Plot
      x={[-far, far]}
      y={[-0.5, 2.5]}
      xTicks={ticks(-far, far, far > 8 ? 4 : 2)}
      xFormat={(v) => (v === 0 ? "in range" : `${v > 0 ? "+" : "−"}${Math.abs(v)}°`)}
      yTicks={[]}
      invertY
      height={150}
      left={62}
      xLabel="← colder than the wax · warmer than the wax →"
      label={`Kick feel on ${misses.length} days against the grip wax's printed range`}
    >
      {(f) => (
        <>
          <line x1={f.x(0)} x2={f.x(0)} y1={f.top} y2={f.bottom} style={{ stroke: "var(--muted)" }} strokeDasharray="3 3" />
          {KICK_KEY.map((k, i) => (
            <text key={k.feel} x={4} y={f.y(i) + 3.5} fontSize={10} style={{ fill: "var(--muted)" }}>
              {k.label}
            </text>
          ))}
          {misses.map((m) => (
            <Dot
              key={m.session}
              cx={f.x(m.offset + jitter(m.session + "x", 0.5))}
              cy={f.y(lane(m.feel) + jitter(m.session, 0.4))}
              color={KICK_KEY[lane(m.feel)].color}
              title={`${m.wax}: ${m.offset === 0 ? "in range" : `${deg(m.offset)} from its range`}, ${KICK_KEY[lane(m.feel)].label.toLowerCase()}`}
            />
          ))}
        </>
      )}
    </Plot>
  );
}

/** The average grip rating on each kind of classic pair, by the air temperature: two bars a band. */
export function SkinOrWaxChart({ rows }: { rows: SkinOrWax[] }) {
  const bar = (v: { average: number; days: number } | null, color: string, what: string) =>
    v ? (
      <span className="flex items-center gap-2">
        <span className="block h-3 rounded-full" style={{ width: `${(v.average / 5) * 70}%`, background: color }} aria-hidden />
        <span className="shrink-0 text-xs tabular-nums">
          {v.average} · {v.days} {v.days === 1 ? "day" : "days"}
        </span>
        <span className="sr-only">{what}</span>
      </span>
    ) : (
      <span className="text-xs text-muted">no days {what}</span>
    );
  return (
    <ul className="flex flex-col gap-3">
      {rows.map((r) => (
        <li key={r.key} className="flex flex-col gap-1">
          <span className="text-sm text-muted">{r.label}</span>
          {bar(r.waxable, SERIES[0], "on the waxable pair")}
          {bar(r.skin, SERIES[2], "on the skin pair")}
        </li>
      ))}
    </ul>
  );
}

/** Forecast air against the air on the day; the dashed line is exactly right, the strip within 2 degrees. */
export function ForecastChart({ check, venues }: { check: ForecastCheck; venues: string[] }) {
  const all = check.points.flatMap((p) => [p.forecast, p.actual]);
  const lo = Math.floor(Math.min(...all) / 5) * 5;
  const hi = Math.ceil(Math.max(...all) / 5) * 5;
  return (
    <Plot
      x={[lo, hi]}
      y={[lo, hi]}
      xTicks={ticks(lo, hi, hi - lo > 25 ? 10 : 5)}
      yTicks={ticks(lo, hi, hi - lo > 25 ? 10 : 5)}
      height={260}
      xLabel="Forecast air temperature (°C)"
      label={`Forecast against measured air temperature on ${check.points.length} days; ${check.within2} within 2 degrees`}
    >
      {(f) => (
        <>
          <polygon
            points={[
              [lo, lo + 2],
              [hi - 2, hi],
              [hi, hi],
              [hi, hi - 2],
              [lo + 2, lo],
              [lo, lo],
            ]
              .map(([a, b]) => `${f.x(a)},${f.y(b)}`)
              .join(" ")}
            style={{ fill: "var(--tile)" }}
          />
          <line x1={f.x(lo)} y1={f.y(lo)} x2={f.x(hi)} y2={f.y(hi)} style={{ stroke: "var(--muted)" }} strokeDasharray="3 3" />
          {check.points.map((p) => (
            <Dot
              key={p.session}
              cx={f.x(p.forecast)}
              cy={f.y(p.actual)}
              color={venueColour(venues, p.venue)}
              title={`Forecast ${deg(p.forecast)}C, on the day ${deg(p.actual)}C${p.venue ? `, ${p.venue}` : ""}`}
            />
          ))}
        </>
      )}
    </Plot>
  );
}

/** Moving pace against the glide rating on skate days; faster is higher, the line joins each rating's average. */
export function PaceGlideChart({ data }: { data: PaceGlide }) {
  const paces = data.points.map((p) => p.pace);
  const lo = Math.floor(Math.min(...paces) / 15) * 15;
  const hi = Math.ceil(Math.max(...paces) / 15) * 15;
  const step = hi - lo > 120 ? 30 : 15;
  return (
    <Plot
      x={[0.5, 5.5]}
      y={[lo, hi]}
      xTicks={[1, 2, 3, 4, 5]}
      xFormat={(v) => `Glide ${v}`}
      yTicks={ticks(lo, hi, step)}
      yFormat={(v) => paceInput(v, "min_km")}
      invertY
      xLabel="Glide rating given after skiing (pace in min/km, faster higher)"
      label={`Pace against glide rating on ${data.points.length} skate days`}
    >
      {(f) => (
        <>
          <polyline
            points={data.byRating.map((r) => `${f.x(r.rating)},${f.y(r.average)}`).join(" ")}
            fill="none"
            style={{ stroke: SERIES[0] }}
            strokeWidth={2}
          />
          {data.points.map((p) => (
            <Dot
              key={p.session}
              cx={f.x(p.rating + jitter(p.session, 0.4))}
              cy={f.y(p.pace)}
              color={SERIES[0]}
              title={`Glide ${p.rating}/5, ${paceInput(p.pace, "min_km")} /km`}
            />
          ))}
        </>
      )}
    </Plot>
  );
}
