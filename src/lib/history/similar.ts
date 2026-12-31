// "Similar to today": History filtered to past sessions in snow like today's
// forecast — within 3 °C, the same snow humidity — best glide first, over all
// seasons. Pure, so it can be tested; the page fetches the forecast.

import { HUMIDITY_BANDS } from "@/lib/catalogue/vocab";

const tenth = (n: number) => Math.round(n * 10) / 10;

/** 3 °C either side, to a tenth; snow is never above 0 °C. */
export function nearRange(snow: number): { tmin: number; tmax: number } {
  return { tmin: Math.max(-40, tenth(snow - 3)), tmax: Math.min(0, tenth(snow + 3)) };
}

/** What pressing Days similar to today sends: the snow it is for, and its humidity where the account's jobs know it. */
export function similarValue(snow: number, humidity?: string): string {
  return humidity ? `${tenth(snow)},${humidity}` : String(tenth(snow));
}

/** Sent by a second press: back to no such filter. */
export const SIMILAR_OFF = "off";

export type Similar = { near: number; snowhum: string[]; tmin: number; tmax: number; period: "all"; sort: "glide" };

/** The filters a press stands for, whatever else the form sent with it; null when it is not one. */
export function readSimilar(raw: string | undefined): Similar | null {
  const [t, humidity] = (raw ?? "").split(",");
  const near = t.trim() === "" ? NaN : Number(t);
  if (!(near >= -40 && near <= 0)) return null;
  return { near, snowhum: (HUMIDITY_BANDS as readonly string[]).includes(humidity) ? [humidity] : [], ...nearRange(near), period: "all", sort: "glide" };
}
