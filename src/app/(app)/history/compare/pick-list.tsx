"use client";

import { LocalTime } from "@/components/local-time";
import { useShowMore } from "@/components/show-more";
import { TECHNIQUE_LABELS } from "@/lib/skis/input";

export type PickRow = {
  id: string;
  occurred_at: string;
  status: string;
  technique: string;
  venue_name: string | null;
  event_name: string | null;
  snow_temp_c: number | null;
  glide_rating: number | null;
  grip_rating: number | null;
};

/** The sessions to tick, 50 at a time as on the tables (the owner's request, 30 December 2026). */
export function PickList({ rows, chosen }: { rows: PickRow[]; chosen: string[] }) {
  const { count, more } = useShowMore(rows.length);
  // One ticked already is drawn wherever it is in the list, so Compare sends it and nobody wonders where it went.
  const drawn = rows.filter((r, i) => i < count || chosen.includes(r.id));

  return (
    <div className="flex flex-col gap-3">
      <ul className="flex flex-col gap-2">
        {drawn.map((r) => (
          <li key={r.id}>
            <label className="flex min-h-11 items-start gap-3 rounded-xl border border-line bg-surface p-3 active:bg-tile">
              <input type="checkbox" name="ids" value={r.id} defaultChecked={chosen.includes(r.id)} className="mt-1 size-5 shrink-0" />
              <span className="min-w-0">
                <span className="block text-sm text-muted">
                  <LocalTime iso={r.occurred_at} format="date" />
                  {r.status === "planned" ? " · Planned" : ""}
                </span>
                <span className="block truncate font-medium">
                  {r.event_name ?? r.venue_name ?? `${TECHNIQUE_LABELS[r.technique as "classic"]} session`}
                </span>
                <span className="block text-sm text-muted">
                  {[
                    TECHNIQUE_LABELS[r.technique as "classic"],
                    r.snow_temp_c !== null ? `Snow ${String(r.snow_temp_c).replace("-", "−")} °C` : null,
                    r.glide_rating ? `Glide ${r.glide_rating}` : null,
                    r.grip_rating ? `Grip ${r.grip_rating}` : null,
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </span>
              </span>
            </label>
          </li>
        ))}
      </ul>
      {more}
    </div>
  );
}
