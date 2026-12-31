"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ratingLine, type LinePoint, type WaxRange } from "@/lib/history/insight-charts";

// A short chart per wax, stacked, all on one air temperature scale so they can
// be compared straight down (the owner's design, 23 December 2026). Drawn at
// the card's real width, not a scaled viewBox: stretched to an iPad each
// chart grew half as tall again, and the owner asked for them short.

const H = 92;
const TOP = 7;
const BOTTOM = H - 22;
const LEFT = 18;
/** The scale's inset, so an end label is not cut off. */
const PAD = 12;

const deg = (t: number) => `${t > 0 ? "+" : t < 0 ? "−" : ""}${Math.abs(t)}°`;
const days = (n: number) => `${n} ${n === 1 ? "day" : "days"}`;
// The reading takes the average's place and the wax's total stays (the owner's call). No count of the days at that
// degree: it was nearly always 1. "~" is a degree not rated; a longer word wrapped the heading on a phone.
const reading = (p: LinePoint) => `${p.days ? "" : "~"}${p.y.toFixed(1)} at ${deg(p.t)}`;

export function WaxLines({ waxes, now = null }: { waxes: WaxRange[]; /** The air at Today's location, drawn as a red line on every chart. */ now?: { air: number; label: string } | null }) {
  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(326);
  const [at, setAt] = useState<{ wax: string; t: number } | null>(null);
  const lines = useMemo(() => waxes.map((w) => ({ ...w, line: ratingLine(w.points) })), [waxes]);

  // The fold is closed at first, so the width is only known once it is opened.
  useEffect(() => {
    if (!box.current) return;
    const seen = new ResizeObserver(([e]) => {
      if (e.contentRect.width > 0) setWidth(Math.round(e.contentRect.width));
    });
    seen.observe(box.current);
    return () => seen.disconnect();
  }, []);

  // The scale fits the days skied: a wax printed down to −30° squeezed every line
  // into the middle. A wider printed band runs off the edge instead.
  const temps = lines.flatMap((w) => w.line.points.map((p) => p.t));
  const lo = Math.min(...temps) - 2;
  const hi = Math.max(...temps) + 2;
  // The scale never stretches to today's air: a warm spell would squeeze every line. The key says so instead.
  const beyond = !now ? null : now.air < lo ? "colder" : now.air > hi ? "warmer" : null;
  const x0 = LEFT + PAD;
  const x1 = width - 16;
  const x = (t: number) => x0 + ((t - lo) / (hi - lo)) * (x1 - x0);
  const edge = (t: number) => Math.max(LEFT, Math.min(width, x(t)));
  const y = (r: number) => BOTTOM - ((r - 1) / 4) * (BOTTOM - TOP);
  const step = [1, 2, 5].find((s) => ((x1 - x0) / (hi - lo)) * s >= 34) ?? 10;
  const ticks: number[] = [];
  for (let t = Math.ceil(lo / step) * step; t <= hi; t += step) ticks.push(t || 0);

  const path = (gap: boolean) => (w: (typeof lines)[number]) =>
    w.line.runs
      .filter((r) => r.gap === gap)
      .map((r) => {
        const h = (r.b - r.a) / 3;
        return `M${x(r.a)},${y(r.ya)}C${x(r.a + h)},${y(r.ca)} ${x(r.b - h)},${y(r.cb)} ${x(r.b)},${y(r.yb)}`;
      })
      .join("");

  return (
    <>
      {now && (
        <p className="flex items-start gap-2 text-sm">
          {!beyond && (
            <svg aria-hidden width="4" height="16" className="mt-0.5 flex-none">
              <line x1={2} x2={2} y1={0} y2={16} strokeWidth={2} style={{ stroke: "var(--now)" }} />
            </svg>
          )}
          <span>
            {now.label}
            {beyond && `, ${beyond} than these charts go`}
          </span>
        </p>
      )}
      <figure>
        <div ref={box} className="flex flex-col divide-y divide-line border-y border-line">
          {lines.map((w) => {
            const pts = w.line.points;
            const read = at?.wax === w.name ? pts.find((p) => p.t === at.t) : undefined;
            const dot = read ?? (pts.length === 1 ? pts[0] : undefined);
            const average = w.points.reduce((n, p) => n + p.rating, 0) / w.points.length;
            const pick = (e: React.PointerEvent<SVGSVGElement>) => {
              const t = lo + ((e.clientX - e.currentTarget.getBoundingClientRect().left - x0) / (x1 - x0)) * (hi - lo);
              const near = pts.reduce((a, b) => (Math.abs(b.t - t) < Math.abs(a.t - t) ? b : a));
              if (at?.wax !== w.name || at.t !== near.t) setAt({ wax: w.name, t: near.t });
            };
            return (
              <div key={w.name} className="py-2">
                <p className="flex justify-between gap-3 text-sm">
                  <span className="font-semibold">{w.name}</span>
                  {/* As wide as the longest reading, so a long name never wraps on a tap and moves the line under the finger. */}
                  <span className="min-w-40 shrink-0 text-right tabular-nums text-muted">
                    {days(w.points.length)} · {read ? <b className="font-semibold text-ink">{reading(read)}</b> : `avg ${average.toFixed(1)}`}
                  </span>
                </p>
                <svg
                  viewBox={`0 0 ${width} ${H}`}
                  className="block w-full touch-pan-y select-none"
                  role="img"
                  aria-label={`${w.name}: average rating ${pts
                    .filter((p) => p.days)
                    .map((p) => `${p.y.toFixed(1)} at ${deg(p.t)}`)
                    .join(", ")}`}
                  onPointerDown={pick}
                  onPointerMove={pick}
                >
                  {w.range && (
                    <rect
                      x={edge(w.range[0])}
                      width={edge(w.range[1]) - edge(w.range[0])}
                      y={TOP}
                      height={BOTTOM - TOP}
                      style={{ fill: "var(--tile)" }}
                    />
                  )}
                  {[1, 3, 5].map((r) => (
                    <g key={r}>
                      <line x1={LEFT} x2={width} y1={y(r)} y2={y(r)} style={{ stroke: "var(--line)" }} />
                      <text x={LEFT - 7} y={y(r) + 4} textAnchor="end" fontSize={12} style={{ fill: "var(--muted)" }}>
                        {r}
                      </text>
                    </g>
                  ))}
                  {ticks.map((t) => (
                    <text key={t} x={x(t)} y={H - 4} textAnchor="middle" fontSize={12} style={{ fill: "var(--muted)" }}>
                      {deg(t)}
                    </text>
                  ))}
                  {now && !beyond && <line x1={x(now.air)} x2={x(now.air)} y1={TOP} y2={BOTTOM} strokeWidth={2} style={{ stroke: "var(--now)" }} />}
                  {read && <line x1={x(read.t)} x2={x(read.t)} y1={TOP} y2={BOTTOM} style={{ stroke: "var(--muted)" }} />}
                  <path d={path(true)(w)} fill="none" strokeWidth={2.5} strokeDasharray="5 4" style={{ stroke: "var(--series-1)" }} />
                  <path d={path(false)(w)} fill="none" strokeWidth={2.5} strokeLinecap="round" style={{ stroke: "var(--series-1)" }} />
                  {/* A rated degree with gaps on both sides was lost in the dashes without its dot. */}
                  {pts
                    .filter((p) => p.days)
                    .map((p) => (
                      <circle key={p.t} cx={x(p.t)} cy={y(p.y)} r={3} style={{ fill: "var(--series-1)" }} />
                    ))}
                  {dot && <circle cx={x(dot.t)} cy={y(dot.y)} r={5} strokeWidth={2} style={{ fill: "var(--series-1)", stroke: "var(--surface)" }} />}
                </svg>
              </div>
            );
          })}
        </div>
        <figcaption className="flex justify-between pt-1 text-sm text-muted">
          <span>← colder</span>
          <span>warmer →</span>
        </figcaption>
      </figure>
      <p className="text-sm text-muted">
        Each dot is a temperature you rated. Dashed: none rated there, so it is filled in from your ratings on each side (shown with a ~). The line is lightly
        smoothed: each dot also counts days one or two degrees away, but less.
      </p>
      <details className="rounded-xl border border-line bg-surface">
        <summary className="flex min-h-11 cursor-pointer items-center px-4 text-sm font-medium active:bg-tile">Show as a table</summary>
        <table className="mx-4 mb-4 w-[calc(100%-2rem)] text-sm">
          <thead>
            <tr className="text-left text-muted">
              <th className="py-1 font-normal">Wax</th>
              <th className="py-1 font-normal">Air</th>
              <th className="py-1 font-normal">Days</th>
              <th className="py-1 text-right font-normal">Average</th>
            </tr>
          </thead>
          <tbody>
            {lines.flatMap((w) =>
              w.line.points
                .filter((p) => p.days)
                .map((p) => (
                  <tr key={`${w.name}-${p.t}`} className="border-t border-line">
                    <td className="py-1 pr-2">{w.name}</td>
                    <td className="py-1 pr-2 whitespace-nowrap">{deg(p.t)}C</td>
                    <td className="py-1 pr-2">{p.days}</td>
                    <td className="py-1 text-right">{p.y.toFixed(1)}</td>
                  </tr>
                )),
            )}
          </tbody>
        </table>
      </details>
    </>
  );
}
