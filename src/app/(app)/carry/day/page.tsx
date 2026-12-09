import { Suspense } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { loadTodayVenue } from "@/lib/venues/today-load";
import { forecastable, loadVenues } from "@/lib/venues/load";
import { forecastFor } from "@/lib/weather/window";
import { DeviceForecast } from "@/components/device-forecast";
import { dayLabel, pastDays, PARTS, PART_LABELS, readPart, readPastDay, type Part } from "@/lib/history/past-day";
import { SKY_LABELS } from "@/lib/history/vocab";
import { NavSelect } from "../nav-select";
import { PastDayForm } from "./past-day-form";

export const metadata: Metadata = { title: "Skied on another day · My Wax Planner" };

/**
 * Skied on another day (the owner's request, 9 December 2026): the
 * conditions of a day skied on waxed skis and recorded afterwards. Morning
 * or afternoon (10:00 or 14:00 at the venue), where, and that day's snow,
 * filled in from Open-Meteo's own record of the weather there; Save makes the
 * session and opens How did it go? (recordPastDay).
 */
export default function PastDayPage({ searchParams }: PageProps<"/carry/day">) {
  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-5 px-4 py-6">
      <Suspense fallback={<p className="text-muted">Loading…</p>}>
        <Body searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

const temp = (n: number) => `${Math.round(n * 10) / 10}`.replace("-", "−");
const choice = "flex min-h-11 flex-1 items-center justify-center rounded-lg border px-3 text-sm";

async function Body({ searchParams }: { searchParams: PageProps<"/carry/day">["searchParams"] }) {
  const supabase = await createClient();
  const [sp, today, venues] = await Promise.all([searchParams, loadTodayVenue(supabase), loadVenues(supabase)]);
  const pick = typeof sp.pick === "string" && /^[0-9a-f-]{36}$/i.test(sp.pick) ? sp.pick : null;
  const first = sp.first === "1";
  const day = readPastDay(sp.day, today.day) ?? pastDays(today.day)[0];
  const part = readPart(sp.part);
  const back = (
    <Link href={`/carry?day=${day}`} className="-mb-3 inline-flex min-h-11 items-center self-start text-sm text-link underline">
      ← Record on skis previously waxed
    </Link>
  );
  if (!pick) {
    return (
      <>
        {back}
        <p className="rounded-xl border border-line bg-surface p-4 text-muted">Pick a pair of skis first.</p>
      </>
    );
  }
  const { data: row, error } = await supabase
    .from("wax_session_list")
    .select("id, ski_name, skier_name, waxes, venue_id")
    .eq("id", pick)
    .maybeSingle();
  if (error) throw new Error(`Could not read that wax job: ${error.message}`);
  if (!row) {
    return (
      <>
        {back}
        <p className="rounded-xl border border-line bg-surface p-4 text-muted">That wax job could not be found.</p>
      </>
    );
  }
  // Where: as asked, else Today's location, else where the wax job was.
  const asked = typeof sp.venue === "string" ? sp.venue : null;
  const venue =
    venues.find((v) => v.id === asked) ?? venues.find((v) => v.id === today.id) ?? venues.find((v) => v.id === (row.venue_id as string | null)) ?? venues[0];
  const r = venue && forecastable(venue) ? await forecastFor(venue, { date: day, time: PARTS[part], hours: 2 }) : null;
  const w = r?.window;
  const partHref = (p: Part) => {
    const u = new URLSearchParams({ pick, day, part: p });
    if (first) u.set("first", "1");
    if (venue) u.set("venue", venue.id);
    return `/carry/day?${u}`;
  };

  return (
    <>
      {back}
      <div>
        <h1 className="text-2xl font-bold">Skied on another day</h1>
        <p className="text-sm text-muted">
          {row.ski_name ?? "Skis not chosen"}
          {row.skier_name ? ` · ${row.skier_name}` : ""}
          {row.waxes ? ` · ${row.waxes}` : ""}
        </p>
      </div>

      <section aria-label="When and where" className="flex flex-col gap-3 rounded-xl border border-line bg-surface p-4">
        <NavSelect label="Day" name="day" value={day} options={pastDays(today.day).map((d) => ({ value: d, label: dayLabel(d) }))} />
        <div className="flex flex-col gap-1">
          <span className="text-sm font-medium">Morning or afternoon</span>
          <div className="flex gap-2">
            {(Object.keys(PARTS) as Part[]).map((p) => (
              <Link
                key={p}
                href={partHref(p)}
                replace
                scroll={false}
                aria-current={p === part ? "true" : undefined}
                className={`${choice} ${p === part ? "border-accent bg-tile font-semibold" : "border-line bg-surface active:bg-tile"}`}
              >
                {PART_LABELS[p]} ({PARTS[p]})
              </Link>
            ))}
          </div>
        </div>
        {venues.length > 0 ? (
          <NavSelect label="Where" name="venue" value={venue?.id ?? ""} options={venues.map((v) => ({ value: v.id, label: v.name }))} />
        ) : (
          <p className="text-sm text-muted">
            Add a location on Today first.{" "}
            <Link href="/" className="text-link underline">
              Go to Today
            </Link>
          </p>
        )}
      </section>

      {venue && (
        <section aria-label="Conditions that day" className="flex flex-col gap-4 rounded-xl border border-line bg-surface p-4">
          <h2>Conditions that day</h2>
          {w ? (
            <p className="text-sm">
              {/* Open-Meteo's own record for that hour, not a forecast made beforehand. */}
              Weather at {venue.name}, {dayLabel(day)} {PARTS[part]}: air {temp(w.air_temp_c)} °C ({temp(w.air_temp_max_c)} to{" "}
              {temp(w.air_temp_min_c)}), {SKY_LABELS[w.sky].toLowerCase()}, wind up to {Math.round(w.wind_kmh)} km/h
              {w.new_snow_cm > 0 ? `, ${Math.round(w.new_snow_cm)} cm new snow` : ""}.
            </p>
          ) : r?.deviceUrl ? (
            <DeviceForecast url={r.deviceUrl} message={r.error ?? "No weather for that day."} className="text-sm" />
          ) : (
            <p className="text-sm text-muted">
              {r?.error ?? `${venue.name} has no position, so there is no weather for it.`} You can still save the snow you found.
            </p>
          )}
          <PastDayForm
            // A new day, time or place: the fields start again from its estimate.
            key={`${day}|${part}|${venue.id}`}
            pick={pick}
            first={first}
            day={day}
            part={part}
            venueId={venue.id}
            estimate={w ? Math.min(0, w.snow_temp_c) : null}
            initial={{
              snow_temp_c: w ? Math.min(0, w.snow_temp_c) : -5,
              snow_humidity_band: w?.snow_humidity_band ?? "dry",
              snow_type: w?.snow_type ?? "fine_grained",
              track: null,
            }}
          />
          <p className="text-sm text-muted">Save makes the session and opens How did it go?, to rate it.</p>
        </section>
      )}
    </>
  );
}
