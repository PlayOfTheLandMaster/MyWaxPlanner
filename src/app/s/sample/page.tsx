import type { Metadata } from "next";
import Link from "next/link";
import { WaxOrPrivate } from "./wax";
import { TINS, tinFor } from "@/lib/weather/tin";

// What a shop's ski label opens (Ski stickers, CLAUDE.md), as a sample the
// owner can print and scan: everything here is made up, and nothing is read.
// Outside the (app) group and in isPublicPath, as any phone must open it.
export const metadata: Metadata = { title: "Sample ski label · My Wax Planner", robots: { index: false, follow: false } };

const BAND: Record<(typeof TINS)[number], string> = {
  green: "bg-tin-green",
  blue: "bg-tin-blue",
  violet: "bg-tin-violet",
  yellow: "bg-tin-yellow",
  red: "bg-tin-red",
};

const DAY: [string, string][] = [
  ["Snow", "−9 °C"],
  ["Snow type", "Fine-grained, older"],
  ["Humidity", "Mid"],
];

export default function SampleLabelPage() {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col px-4 py-6">
      <div className="flex flex-col gap-5 rounded-2xl border border-line bg-surface p-4">
        <header className="flex items-center gap-3">
          <svg viewBox="0 0 52 52" aria-hidden className="size-14 shrink-0 text-accent">
            <circle cx="26" cy="26" r="26" fill="currentColor" />
            <path d="M9 37 22 15l7 11 4-6 10 17z" fill="var(--surface)" />
          </svg>
          <div className="min-w-0">
            <p className="font-display text-xl font-bold">Sample Ski Shop</p>
            <a href="https://www.example.com" rel="noopener noreferrer" className="inline-flex min-h-11 items-center text-link underline">
              www.example.com
            </a>
          </div>
        </header>
        <WaxOrPrivate />
        <section aria-labelledby="day" className="border-t border-line pt-4">
          <h2 id="day" className="text-lg font-semibold">
            Waxed for these conditions
          </h2>
          <p>
            Saturday 2 January 2027
            <br />
            Sovereign Lake Nordic Centre
          </p>
          <p className="mt-1 flex items-baseline gap-2">
            <span className="font-display text-5xl font-bold">−7 °C</span> air, forecast
          </p>
          <div aria-hidden className="relative mt-3">
            <div className="flex h-3 overflow-hidden rounded-full">
              {TINS.map((t) => (
                <span key={t} className={`flex-1 ${BAND[t]}`} />
              ))}
            </div>
            <span
              className="absolute top-1/2 size-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-4 border-ink bg-surface"
              style={{ left: `${tinFor(-7).at}%` }}
            />
          </div>
          <dl className="mt-3">
            {DAY.map(([k, v]) => (
              <div key={k} className="flex justify-between gap-4 py-1">
                <dt className="text-muted">{k}</dt>
                <dd className="text-right font-semibold">{v}</dd>
              </div>
            ))}
          </dl>
        </section>
        <footer className="border-t border-line pt-3 text-center text-sm text-muted">
          <p>Powered by My Wax Planner</p>
          {/* Signed out, this leads to the sign-in page. */}
          <Link href="/" prefetch={false} className="inline-flex min-h-11 items-center px-3 text-base font-semibold text-link underline">
            www.mywaxplanner.com
          </Link>
          <p>This is a sample: the shop, the wax job and the conditions are made up.</p>
        </footer>
      </div>
    </main>
  );
}
