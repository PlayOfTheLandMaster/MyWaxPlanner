import { Suspense } from "react";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { BackLink } from "@/components/nav-trail";
import { ConfirmDelete } from "@/components/confirm-delete";
import { LocalTime } from "@/components/local-time";
import { panel } from "@/components/fold";
import { pageMain } from "@/components/ui";
import { createClient } from "@/lib/supabase/server";
import { isAdmin } from "@/lib/learn/load";
import { KIND_LABELS, pageName, type Feedback } from "@/lib/app-feedback/pages";
import { deleteFeedback } from "../actions";

export const metadata: Metadata = { title: "Feedback · My Wax Planner" };

const SHOWN = 200;

/** What people sent from "Feedback on this page", newest first. Not skier feedback, which is on a trip or a session. */
export default function FeedbackPage() {
  return (
    <main className={pageMain}>
      <div>
        <BackLink fallback="/account/admin" />
        <h1 className="text-2xl font-bold">Feedback</h1>
      </div>
      <Suspense fallback={<p className="text-muted">Loading…</p>}>
        <List />
      </Suspense>
    </main>
  );
}

async function List() {
  const supabase = await createClient();
  if (!(await isAdmin(supabase))) notFound();
  const { data, error, count } = await supabase
    .from("app_feedback")
    .select("id, email, page, kind, about, message, created_at", { count: "exact" })
    .order("created_at", { ascending: false })
    .limit(SHOWN);
  // An unread list must not look like an empty one.
  if (error) throw new Error(`The feedback could not be loaded: ${error.message}`);
  const rows = (data ?? []) as (Feedback & { id: string; email: string | null; created_at: string })[];
  if (rows.length === 0) {
    return (
      <p className="rounded-xl border border-line bg-surface p-4 text-sm text-muted">
        No feedback yet. It arrives here when someone fills in Feedback on this page, at the foot of any page.
      </p>
    );
  }
  return (
    <>
      <ul className={panel}>
        {rows.map((r) => (
          <li key={r.id} className="flex flex-col gap-1 px-4 py-3">
            <div className="flex items-center justify-between gap-3">
              <span className="min-w-0">
                <span className="block font-semibold">{pageName(r.page)}</span>
                <span className="block text-sm text-muted">{[KIND_LABELS[r.kind] ?? r.kind, r.about].filter(Boolean).join(" · ")}</span>
              </span>
              <ConfirmDelete icon action={deleteFeedback.bind(null, r.id)} label={`feedback on ${pageName(r.page)}`} />
            </div>
            {/* Plain text, never HTML: anyone with an account wrote it. */}
            <p className="break-words whitespace-pre-wrap">{r.message}</p>
            <p className="text-sm break-words text-muted">
              {r.email ?? "No email"} · <LocalTime iso={r.created_at} />
            </p>
          </li>
        ))}
      </ul>
      {(count ?? 0) > rows.length && (
        <p className="rounded-xl border border-line bg-surface p-4 text-sm text-muted">
          The newest {rows.length} of {count}. Delete some to see the older ones.
        </p>
      )}
    </>
  );
}
