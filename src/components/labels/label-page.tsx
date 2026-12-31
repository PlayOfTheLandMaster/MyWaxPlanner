import type React from "react";
import Link from "next/link";
import { TinBand } from "@/components/weather-fold";
import { labelSnow, shownWebsite, type LabelView } from "@/lib/labels/view";
import { showSkiCode } from "@/lib/skis/code";
import { temp } from "@/lib/history/share";

/** The card a ski label opens, for the sample and a real one alike: the shop, the waxes (`wax`), the conditions they were chosen for. */
export function LabelPage({
  shop,
  logo,
  ski = null,
  qr,
  wax,
  day,
  venue,
  conditions,
  ahead,
  expected = null,
  note,
  rate,
}: {
  shop: { name: string; website: string | null };
  logo: React.ReactNode;
  /** The pair waxed, by maker, model and Ski ID: never by its own name. */
  ski?: LabelView["ski"];
  /** The label's own QR code, for the shop alone: anyone else has just scanned it. */
  qr?: React.ReactNode;
  wax: React.ReactNode;
  /** Null while the day to ski is not chosen. */
  day: string | null;
  venue: string | null;
  conditions: LabelView["conditions"];
  /** Waxed before the day it is for, so the figures are a forecast. */
  ahead: boolean;
  /** The air temperature it was waxed for, in place of a day and its conditions. */
  expected?: number | null;
  note?: string;
  /** The customer's rating, where it is offered. */
  rate?: React.ReactNode;
}) {
  const air = conditions?.air_temp_c ?? null;
  return (
    <>
      <header className="flex flex-col items-start gap-3">
        {logo}
        <div className="min-w-0">
          <p className="font-display text-xl font-bold break-words">{shop.name}</p>
          {shop.website && (
            <a href={shop.website} rel="noopener noreferrer nofollow" className="inline-flex min-h-11 max-w-full items-center break-all text-link underline">
              {shownWebsite(shop.website)}
            </a>
          )}
        </div>
      </header>
      {ski && (
        <section aria-label="Skis" className="border-t border-line pt-4">
          {(ski.brand || ski.model) && <p className="font-display text-xl font-semibold break-words">{[ski.brand, ski.model].filter(Boolean).join(" ")}</p>}
          <p>Ski ID {showSkiCode(ski.code)}</p>
        </section>
      )}
      {qr && <div className="border-t border-line pt-4">{qr}</div>}
      <section aria-label="Wax" className="flex flex-col gap-3 border-t border-line pt-4">
        {wax}
      </section>
      <section aria-labelledby="day" className="border-t border-line pt-4">
        <h2 id="day" className="text-lg font-semibold">
          {day === null && expected !== null ? "Waxed for about" : "Waxed for these conditions"}
        </h2>
        {day === null && expected !== null ? (
          <>
            <p className="mt-1 mb-2 flex items-baseline gap-2">
              <span className="font-display text-5xl font-bold">{temp(Number(expected))}</span> air
            </p>
            <TinBand c={Number(expected)} />
          </>
        ) : day === null ? (
          <p>No day or temperature was noted.</p>
        ) : (
          <>
            <p>{day}</p>
            {venue && <p>{venue}</p>}
            {conditions === null && <p className="mt-2 text-muted">No conditions were saved for this day.</p>}
            {air !== null && (
              <>
                <p className="mt-1 mb-2 flex items-baseline gap-2">
                  <span className="font-display text-5xl font-bold">{temp(Number(air))}</span> {ahead ? "air, forecast" : "air"}
                </p>
                <TinBand c={Number(air)} />
              </>
            )}
            {conditions && (
              <dl className="mt-3">
                {labelSnow(conditions).map(([k, v]) => (
                  <div key={k} className="flex justify-between gap-4 py-1">
                    <dt className="shrink-0 text-muted">{k}</dt>
                    <dd className="text-right font-semibold">{v}</dd>
                  </div>
                ))}
              </dl>
            )}
          </>
        )}
      </section>
      {rate && <div className="border-t border-line pt-4">{rate}</div>}
      <footer className="border-t border-line pt-3 text-center text-sm text-muted">
        <p>Powered by My Wax Planner</p>
        {/* Signed out, this leads to the sign-in page. */}
        <Link href="/" prefetch={false} className="inline-flex min-h-11 items-center px-3 text-base font-semibold text-link underline">
          www.mywaxplanner.com
        </Link>
        {note && <p>{note}</p>}
      </footer>
    </>
  );
}
