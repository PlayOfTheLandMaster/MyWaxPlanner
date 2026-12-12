import Link from "next/link";
import type { CompareSection } from "@/lib/history/compare";
import type { Session } from "@/lib/history/load";
import { TECHNIQUE_LABELS } from "@/lib/skis/input";
import { LocalTime } from "@/components/local-time";

/**
 * The sessions as columns, the rows grouped by section. Only the section headings are tinted (the owner's
 * call, 12 December 2026); every row is white, and one that differs is bold with an accent bar on its label.
 */
export function CompareTable({
  sessions,
  sections,
}: {
  sessions: Pick<Session, "id" | "occurred_at" | "event_name" | "venue" | "technique">[];
  sections: CompareSection[];
}) {
  return (
    <div className="overflow-x-auto rounded-xl border border-line bg-surface">
      {/* Fixed layout: the label column keeps its width and every session gets an equal share.
          Left to the browser, the first session's long values took most of the row on iPad. */}
      <table className="w-full table-fixed border-collapse text-sm" style={{ minWidth: `${8 + sessions.length * 11}rem` }}>
        <thead>
          <tr className="border-b border-line">
            <th scope="col" className="sticky left-0 w-32 bg-surface p-3 text-left font-normal text-muted">
              <span className="sr-only">What</span>
            </th>
            {sessions.map((s) => (
              <th key={s.id} scope="col" className="p-3 text-left align-top">
                <Link href={`/history/${s.id}`} className="font-semibold text-link underline">
                  {s.event_name ?? s.venue?.name ?? `${TECHNIQUE_LABELS[s.technique as "classic"]} session`}
                </Link>
                {/* A race is headed by its event, so its venue goes underneath: there is no Venue row. */}
                {s.event_name && s.venue?.name && <span className="block font-normal text-muted">{s.venue.name}</span>}
                <span className="block font-normal text-muted">
                  <LocalTime iso={s.occurred_at} format="date" />
                </span>
              </th>
            ))}
          </tr>
        </thead>
        {sections.map((sec) => (
          <tbody key={sec.title}>
            <tr>
              <th colSpan={sessions.length + 1} scope="colgroup" className="bg-tile px-3 py-2 text-left text-xs font-semibold tracking-wide text-muted uppercase">
                {sec.title}
              </th>
            </tr>
            {sec.rows.map((r) => (
              <tr key={r.label} className="border-t border-line bg-surface">
                <th scope="row" className={`sticky left-0 p-3 text-left align-top font-medium bg-surface ${r.differs ? "shadow-[inset_4px_0_0_var(--accent)]" : ""}`}>
                  {r.differs && <span className="sr-only">Differs: </span>}
                  {r.label}
                </th>
                {r.values.map((v, i) => (
                  <td key={i} className={`p-3 align-top ${r.differs ? "font-semibold" : ""}`}>
                    {v === null ? (
                      <span className="text-muted">—</span>
                    ) : r.kind === "link" ? (
                      // 44 px to tap, pulled into the cell's padding so the row keeps its height (as History's chart).
                      <a href={v} target="_blank" rel="noopener noreferrer" className="-my-3 inline-flex min-h-11 items-center font-normal text-link underline">
                        View on Strava ↗
                      </a>
                    ) : (
                      v
                    )}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        ))}
      </table>
    </div>
  );
}
