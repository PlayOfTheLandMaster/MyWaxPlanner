// Admin → Sources: where the shared data comes from, when each source was last
// checked and what its waxes still lack. Pure, so it is tested; load.ts reads.
import { isIroned } from "@/lib/catalogue/ironed";
import { csvLine } from "@/lib/history/csv";

export type SourceKind = "wax" | "place" | "learn";
export const KIND_TITLES: Record<SourceKind, string> = { wax: "Waxes", place: "Places and weather", learn: "Learn" };

export type SourceCheck = { id: string; checked_on: string; changes: string };
export type Source = {
  id: string;
  kind: SourceKind;
  name: string;
  brand_id: string | null;
  urls: string[];
  gives: string;
  rules: string;
  notes: string;
  /** Newest first. */
  checks: SourceCheck[];
};

export type CatalogueWax = {
  brand_id: string;
  category: string;
  category_group: string | null;
  form: string | null;
  published_temp_min_c: number | string | null;
  published_temp_max_c: number | string | null;
  temp_min_c: number | string | null;
  temp_max_c: number | string | null;
  iron_temp_c: number | null;
  snow_types: string[] | null;
};
export type WaxCounts = { waxes: number; noRange: number; noSnow: number; noIron: number };

/** Waxes per maker, and how many lack a figure that kind of wax should have: a cleaner needs no range, a liquid no iron. */
export function countWaxes(waxes: CatalogueWax[]): Map<string, WaxCounts> {
  const out = new Map<string, WaxCounts>();
  for (const w of waxes) {
    const c = out.get(w.brand_id) ?? { waxes: 0, noRange: 0, noSnow: 0, noIron: 0 };
    out.set(w.brand_id, c);
    c.waxes += 1;
    const chosenBySnow = (w.category_group === "glide" || w.category_group === "grip") && w.category !== "base_prep" && w.category !== "binder";
    if (chosenBySnow && [w.published_temp_min_c, w.published_temp_max_c, w.temp_min_c, w.temp_max_c].every((t) => t === null)) c.noRange += 1;
    if (chosenBySnow && !w.snow_types?.length) c.noSnow += 1;
    if (isIroned(w.category, w.form) && w.iron_temp_c === null) c.noIron += 1;
  }
  return out;
}

export function countsText(c: WaxCounts): string {
  const gaps = [
    c.noRange && `${c.noRange} with no temperature range`,
    c.noSnow && `${c.noSnow} with no snow type`,
    c.noIron && `${c.noIron} with no iron temperature`,
  ].filter(Boolean);
  return [`${c.waxes} ${c.waxes === 1 ? "wax" : "waxes"}`, ...gaps].join(", ");
}

/**
 * The refresh is once a year, before the season: from each 1 October every
 * source not checked since that day is due. Dates are "2026-12-29".
 */
export function isDue(lastChecked: string | undefined, today: string): boolean {
  const year = Number(today.slice(0, 4)) - (today.slice(5) < "10-01" ? 1 : 0);
  return !lastChecked || lastChecked < `${year}-10-01`;
}

export const dueCount = (sources: Pick<Source, "checks">[], today: string): number => sources.filter((s) => isDue(s.checks[0]?.checked_on, today)).length;

/** "11 Dec 2026". A plain date, so no time zone can move it. */
export const dateText = (iso: string): string =>
  new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(`${iso}T00:00:00Z`));

export type SourceEdit = { urls: string[]; gives: string; rules: string; notes: string };

/** The edit form, checked before the database checks it again. Links are one a line. */
export function readSource(f: FormData): { edit: SourceEdit } | { error: string } {
  const text = (k: string) => String(f.get(k) ?? "").replace(/\r\n/g, "\n").trim();
  const urls = text("urls").split("\n").map((u) => u.trim()).filter(Boolean);
  for (const u of urls) {
    if (!/^https:\/\/\S+$/.test(u) || !URL.canParse(u)) return { error: `A link must start with https:// and have no spaces: ${u.slice(0, 80)}` };
  }
  const edit = { urls, gives: text("gives"), rules: text("rules"), notes: text("notes") };
  if (edit.gives.length > 1000 || edit.rules.length > 1000) return { error: "Keep What we take and Rules to 1,000 characters each." };
  if (edit.notes.length > 2000) return { error: "Keep the notes to 2,000 characters." };
  return { edit };
}

export function readCheck(f: FormData, today: string): { checked_on: string; changes: string } | { error: string } {
  const on = String(f.get("checked_on") ?? "");
  const changes = String(f.get("changes") ?? "").replace(/\r\n/g, "\n").trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(on) || Number.isNaN(Date.parse(on)) || on < "2026-01-01") return { error: "Choose the date it was checked." };
  if (on > today) return { error: "The date checked cannot be after today." };
  if (changes.length > 2000) return { error: "Keep what changed to 2,000 characters." };
  return { checked_on: on, changes };
}

/** Everything on the page as a spreadsheet, a row a source, its checks newest first. */
export function sourcesCsv(sources: Source[], counts: Map<string, WaxCounts>, today: string): string {
  const head = ["Group", "Source", "Links", "What we take", "Rules", "Notes for next time", "Last checked", "Due", "Waxes", "No temperature range", "No snow type", "No iron temperature", "Checks"];
  const rows = sources.map((s) => {
    const c = s.brand_id ? counts.get(s.brand_id) : undefined;
    const last = s.checks[0]?.checked_on;
    return csvLine([
      KIND_TITLES[s.kind], s.name, s.urls.join("\n"), s.gives, s.rules, s.notes, last ?? "", isDue(last, today) ? "Due" : "",
      c?.waxes ?? "", c?.noRange ?? "", c?.noSnow ?? "", c?.noIron ?? "",
      s.checks.map((k) => `${k.checked_on}: ${k.changes || "Checked"}`).join("\n"),
    ]);
  });
  // The mark that tells a spreadsheet the text is UTF-8, as History's download has.
  return `\uFEFF${[csvLine(head), ...rows].join("\r\n")}\r\n`;
}
