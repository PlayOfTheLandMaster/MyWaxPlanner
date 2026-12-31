// "Similar to today": History filtered to past sessions in snow like today's
// forecast — within 3 °C, the same snow humidity — best glide first, over all
// seasons. Pure, so it can be tested; the page fetches the forecast.

const tenth = (n: number) => Math.round(n * 10) / 10;

/** 3 °C either side, to a tenth; snow is never above 0 °C. */
export function nearRange(snow: number): { tmin: number; tmax: number } {
  return { tmin: Math.max(-40, tenth(snow - 3)), tmax: Math.min(0, tenth(snow + 3)) };
}

export function similarQuery(today: { snow_temp_c: number; snow_humidity_band: string }): string {
  const { tmin, tmax } = nearRange(today.snow_temp_c);
  return new URLSearchParams({
    period: "all",
    tmin: String(tmin),
    tmax: String(tmax),
    snowhum: today.snow_humidity_band,
    sort: "glide",
  }).toString();
}
