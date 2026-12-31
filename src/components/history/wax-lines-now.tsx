import { DeviceForecast } from "@/components/device-forecast";
import { temp } from "@/lib/history/share";
import type { WaxRange } from "@/lib/history/insight-charts";
import { loadForecastNow } from "@/lib/weather/now";
import { WaxLines } from "./wax-lines";

/** The wax lines with a red one at the air temperature now at Today's location (the owner's request, 31 December 2026). */
export async function WaxLinesNow({ waxes }: { waxes: WaxRange[] }) {
  const f = await loadForecastNow();
  const w = f?.window;
  return (
    <>
      {f && !w && (f.deviceUrl ? <DeviceForecast url={f.deviceUrl} message={f.error ?? ""} className="" /> : <p className="text-sm text-muted">{f.error}</p>)}
      <WaxLines waxes={waxes} now={f && w ? { air: w.air_temp_c, label: `Now at ${f.venue.name}: ${temp(w.air_temp_c)}` } : null} />
    </>
  );
}
