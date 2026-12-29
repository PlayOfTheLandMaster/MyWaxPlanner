import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { BackLink } from "@/components/nav-trail";
import { panel } from "@/components/fold";
import { rowClass } from "@/components/row";
import { btnSecondaryLink, pageMain } from "@/components/ui";
import { createClient } from "@/lib/supabase/server";
import { isAdmin } from "@/lib/learn/load";
import { loadSources, loadWaxCounts, readerDate } from "@/lib/sources/load";
import { countsText, dateText, dueCount, isDue, KIND_TITLES, type SourceKind } from "@/lib/sources/sources";
import { Due } from "./due";

export const metadata: Metadata = { title: "Sources · My Wax Planner" };

/** Where the shared waxes, places and videos come from, and which sources are due for the yearly check. */
export default function SourcesPage() {
  return (
    <main className={pageMain}>
      <div>
        <BackLink fallback="/account/admin" />
        <h1 className="text-2xl font-bold">Sources</h1>
      </div>
      <Suspense fallback={<p className="text-muted">Loading…</p>}>
        <Sources />
      </Suspense>
    </main>
  );
}

async function Sources() {
  const supabase = await createClient();
  if (!(await isAdmin(supabase))) notFound();
  const [sources, today] = await Promise.all([loadSources(supabase), readerDate()]);
  const { counts, unrecorded } = await loadWaxCounts(supabase, sources);
  const due = dueCount(sources, today);
  return (
    <>
      <div className="flex flex-col items-start gap-3 rounded-xl border border-line bg-surface p-4">
        <p>
          <span className="font-semibold">{due === 0 ? "Every source is up to date." : `${due} of ${sources.length} sources ${due === 1 ? "is" : "are"} due for a check.`}</span>{" "}
          Each one is due again every 1 October. To start the yearly refresh, ask Claude to refresh the sources.
        </p>
        {/* A file, not a page: the client router cannot follow it. */}
        <a href="/account/admin/sources/export" download className={btnSecondaryLink}>
          Download as spreadsheet
        </a>
      </div>
      {unrecorded.length > 0 && (
        <p role="alert" className="rounded-xl border border-line bg-surface p-4 text-sm text-danger">
          Shared waxes with no source recorded: {unrecorded.join(", ")}.
        </p>
      )}
      {(Object.keys(KIND_TITLES) as SourceKind[]).map((kind) => (
        <section key={kind} aria-labelledby={kind} className="flex flex-col gap-2">
          <h2 id={kind} className="text-xl font-semibold">
            {KIND_TITLES[kind]}
          </h2>
          <ul className={panel}>
            {sources
              .filter((s) => s.kind === kind)
              .map((s) => {
                const c = s.brand_id ? counts.get(s.brand_id) : undefined;
                const last = s.checks[0]?.checked_on;
                return (
                  <li key={s.id}>
                    <Link href={`/account/admin/sources/${s.id}`} className={rowClass}>
                      <span className="flex min-w-0 flex-1 flex-col">
                        <span className="flex items-center gap-2 font-semibold">
                          {s.name}
                          {isDue(last, today) && <Due />}
                        </span>
                        {c && <span className="text-sm">{countsText(c)}</span>}
                        <span className="text-sm text-muted">{last ? `Checked ${dateText(last)}` : "Not checked yet"}</span>
                      </span>
                      <span aria-hidden className="text-xl text-muted">
                        ›
                      </span>
                    </Link>
                  </li>
                );
              })}
          </ul>
        </section>
      ))}
    </>
  );
}
