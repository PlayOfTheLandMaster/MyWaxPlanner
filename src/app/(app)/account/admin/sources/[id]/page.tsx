import { Suspense } from "react";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { BackLink } from "@/components/nav-trail";
import { ConfirmDelete } from "@/components/confirm-delete";
import { panel } from "@/components/fold";
import { pageMain } from "@/components/ui";
import { createClient } from "@/lib/supabase/server";
import { isAdmin } from "@/lib/learn/load";
import { loadSources, loadWaxCounts, readerDate } from "@/lib/sources/load";
import { countsText, dateText, isDue } from "@/lib/sources/sources";
import { deleteCheck } from "../actions";
import { Due } from "../due";
import { CheckForm, SourceForm } from "./forms";

export const metadata: Metadata = { title: "Source · My Wax Planner" };

export default function SourcePage({ params }: PageProps<"/account/admin/sources/[id]">) {
  return (
    <main className={pageMain}>
      <Suspense fallback={<p className="text-muted">Loading…</p>}>
        <SourceDetails params={params} />
      </Suspense>
    </main>
  );
}

async function SourceDetails({ params }: { params: PageProps<"/account/admin/sources/[id]">["params"] }) {
  const supabase = await createClient();
  const [{ id }, admin] = await Promise.all([params, isAdmin(supabase)]);
  if (!admin) notFound();
  const [sources, today] = await Promise.all([loadSources(supabase), readerDate()]);
  const s = sources.find((x) => x.id === id);
  if (!s) notFound();
  const counts = s.brand_id ? (await loadWaxCounts(supabase, sources)).counts.get(s.brand_id) : undefined;
  const last = s.checks[0]?.checked_on;

  return (
    <>
      <div>
        <BackLink fallback="/account/admin/sources" />
        <h1 className="flex items-center gap-3 text-2xl font-bold">
          {s.name}
          {isDue(last, today) && <Due />}
        </h1>
      </div>

      <section aria-label="About this source" className="flex flex-col gap-3 rounded-2xl border border-line bg-surface p-4">
        {counts && <p className="font-semibold">{countsText(counts)}</p>}
        {s.urls.length > 0 && (
          <ul>
            {s.urls.map((u) => (
              <li key={u}>
                <a href={u} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center break-all text-link underline active:opacity-70">
                  {u.replace(/^https:\/\/(www\.)?/, "").replace(/\/$/, "")} ↗
                </a>
              </li>
            ))}
          </ul>
        )}
        <Text title="What we take" text={s.gives} />
        <Text title="Rules" text={s.rules} />
        <Text title="Notes for next time" text={s.notes} />
        <details>
          <summary className="flex min-h-11 cursor-pointer items-center font-semibold text-link">Edit</summary>
          {/* Keyed on what is saved, so the boxes show it after a save. */}
          <SourceForm key={JSON.stringify([s.urls, s.gives, s.rules, s.notes])} source={s} />
        </details>
      </section>

      <section aria-labelledby="checks" className="flex flex-col gap-2">
        <h2 id="checks" className="text-xl font-semibold">
          Checks
        </h2>
        <div className={panel}>
          <details>
            <summary className="flex min-h-14 cursor-pointer items-center px-4 font-semibold active:bg-tile">Record a check</summary>
            {/* Keyed on the newest check, so it is empty and shut again after one is saved. */}
            <CheckForm key={s.checks[0]?.id ?? "none"} id={s.id} today={today} />
          </details>
          {s.checks.length === 0 && <p className="px-4 py-3 text-sm text-muted">Not checked yet.</p>}
          {s.checks.map((c) => (
            <div key={c.id} className="flex items-center justify-between gap-3 px-4 py-2">
              <span className="min-w-0">
                <span className="block font-semibold">{dateText(c.checked_on)}</span>
                <span className="block text-sm break-words whitespace-pre-wrap">{c.changes || "Checked, nothing noted."}</span>
              </span>
              <ConfirmDelete icon action={deleteCheck.bind(null, c.id, s.id)} label={`the check of ${dateText(c.checked_on)}`} />
            </div>
          ))}
        </div>
      </section>
    </>
  );
}

function Text({ title, text }: { title: string; text: string }) {
  if (!text) return null;
  return (
    <div>
      <h2 className="text-base font-semibold">{title}</h2>
      <p className="break-words whitespace-pre-wrap">{text}</p>
    </div>
  );
}
