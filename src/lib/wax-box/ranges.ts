// A temperature range typed on a form, either way round. Wax packaging prints
// the warmer end first ("−1 to −10 °C"), and the form's From box asks for the
// colder end, so a range copied off the tin was refused as "runs backwards"
// and the wax was not saved. A range has two ends and no direction: the
// colder one goes into From. (The catalogue CSV still reports a backwards
// range, since there it is a mistake in a file someone can fix.) Pure, so it
// can be tested.

import { readNumber } from "@/lib/catalogue/csv";

const PAIRS: [string, string][] = [
  ["published_temp_min_c", "published_temp_max_c"],
  ["snow_temp_min_c", "snow_temp_max_c"],
  ["old_published_temp_min_c", "old_published_temp_max_c"],
  ["old_snow_temp_min_c", "old_snow_temp_max_c"],
];

export function colderFirst(record: Record<string, string>): Record<string, string> {
  const out = { ...record };
  for (const [from, to] of PAIRS) {
    const a = readNumber(out[from] ?? "");
    const b = readNumber(out[to] ?? "");
    if (typeof a === "number" && typeof b === "number" && a > b) [out[from], out[to]] = [out[to], out[from]];
  }
  return out;
}
