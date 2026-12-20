// The one line under each Insights chart that says what it found, in plain
// words. Only what the numbers show: no advice, and nothing about a wax that
// the dots do not carry.
import { temp } from "./share";
import { paceInput } from "./pace";
import type { DayPoint, ForecastCheck, KickMiss, PaceGlide, PairPoints, SkinOrWax, WaxRange } from "./insight-charts";

const avg = (xs: number[]) => Math.round((xs.reduce((a, b) => a + b, 0) / xs.length) * 10) / 10;
const days = (n: number) => `${n} ${n === 1 ? "day" : "days"}`;

export function seasonFinding(points: DayPoint[], venues: string[]): string {
  const airs = points.map((d) => d.air);
  const base = `${days(points.length)} skied, from ${temp(Math.min(...airs))} to ${temp(Math.max(...airs))}.`;
  if (venues.length < 2) return base;
  const at = venues.map((v) => ({ v, a: points.filter((d) => d.venue === v).map((d) => d.air) })).filter((x) => x.a.length);
  return `${base} On average ${at.map((x) => `${x.v} was ${temp(avg(x.a))}`).join(" and ")}.`;
}

export function rangeFinding(waxes: WaxRange[], word: string): string {
  const printed = waxes.filter((w) => w.range);
  const pts = printed.flatMap((w) => w.points.map((p) => ({ ...p, out: p.air < w.range![0] || p.air > w.range![1] })));
  if (!pts.length) return `None of these ${word} waxes has a printed air range yet.`;
  const out = pts.filter((p) => p.out);
  const inside = pts.filter((p) => !p.out);
  if (!out.length) return `Every day was inside the wax's printed range.`;
  if (!inside.length) return `Every day was outside the wax's printed range.`;
  return `${out.length} of ${pts.length} uses were outside the wax's printed range. Those rated ${avg(out.map((p) => p.rating))} for ${word} on average, against ${avg(inside.map((p) => p.rating))} inside it.`;
}

export function pairsFinding(pairs: PairPoints[]): string {
  const best = pairs
    .map((p) => {
      const b = [...p.bands].filter((x) => x.days >= 2).sort((a, c) => c.average - a.average || c.days - a.days)[0];
      return b ? `${p.ski} did best from ${temp(b.from)} to ${temp(b.from + 3)} (${b.average} on ${days(b.days)})` : null;
    })
    .filter(Boolean);
  return best.length ? `${best.join("; ")}.` : "Not enough days in any one band yet to compare the pairs.";
}

export function skinFinding(rows: SkinOrWax[]): string {
  const parts = rows
    .filter((r) => r.waxable && r.skin && r.waxable.average !== r.skin.average)
    .map((r) => {
      const skinWins = r.skin!.average > r.waxable!.average;
      return `${r.label.charAt(0).toLowerCase()}${r.label.slice(1)} the ${skinWins ? "skin" : "waxable"} pair gripped better (${
        skinWins ? r.skin!.average : r.waxable!.average
      } against ${skinWins ? r.waxable!.average : r.skin!.average})`;
    });
  if (!parts.length) return "No temperature band has days on both pairs with a difference yet.";
  const s = parts.join("; ");
  return `${s.charAt(0).toUpperCase()}${s.slice(1)}.`;
}

export function kickFinding(misses: KickMiss[]): string {
  const inside = misses.filter((m) => m.offset === 0);
  const held = inside.filter((m) => m.feel === "good").length;
  const slipWarm = misses.filter((m) => m.feel === "slipping" && m.offset > 0).length;
  const iceCold = misses.filter((m) => m.feel === "icing" && m.offset < 0).length;
  const parts = [`Of ${days(inside.length)} inside the wax's range, ${held} held well`];
  if (slipWarm) parts.push(`${slipWarm} slipped when it was warmer than the wax`);
  if (iceCold) parts.push(`${iceCold} iced when it was colder`);
  return `${parts.join("; ")}.`;
}

export function forecastFinding(c: ForecastCheck): string {
  const base = `${c.within2} of ${c.points.length} forecasts were within 2 °C of the day.`;
  if (!c.farOff || c.farOffGlide == null || c.glide == null) return base;
  return `${base} On the ${days(c.farOff)} it was off by more than 3 °C, the glide rating averaged ${c.farOffGlide}, against ${c.glide} overall.`;
}

export function paceFinding(p: PaceGlide): string {
  const lo = p.byRating[0];
  const hi = p.byRating.at(-1)!;
  return `A glide of ${hi.rating} averaged ${paceInput(hi.average, "min_km")} /km and a glide of ${lo.rating} ${paceInput(lo.average, "min_km")} /km. Pace also depends on the course and how hard you skied.`;
}
