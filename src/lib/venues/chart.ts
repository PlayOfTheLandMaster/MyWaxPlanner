// The Venues screen as a chart (the owner's request, 29 December 2026), drawn
// as History is. Its columns, cells and filters. Pure, so they are tested;
// venues/venues-chart.tsx draws them.

import { columnSet, numCell, textCell, type ChartColumn, type ChartRow } from "@/lib/chart/columns";
import type { VenueRow } from "./load";

export type VenueOwner = "yours" | "shared" | "hidden";
export type ChartVenue = VenueRow & { home: boolean; sessions: number };

export const OWNER_LABELS: Record<VenueOwner, string> = { yours: "Yours", shared: "Shared", hidden: "Hidden" };

const VENUE_COLUMNS: ChartColumn[] = [
  { key: "name", label: "Venue", first: true, kind: "text" },
  { key: "home", label: "Home", first: true, kind: "number" },
  { key: "region", label: "Area", first: true, kind: "text" },
  { key: "height", label: "Height", first: true, kind: "number" },
  { key: "sessions", label: "Your sessions", first: true, kind: "number" },
  { key: "owner", label: "Whose", first: true, kind: "text" },
  { key: "remove", label: "Remove", first: true, kind: "text" },
  { key: "position", label: "Position", first: false, kind: "number" },
];

/** The name stays on the left, where it sticks while the rest scrolls. */
export const VENUE_SET = columnSet(VENUE_COLUMNS, ["name"]);

export const ownerOf = (v: Pick<VenueRow, "user_id" | "hidden">): VenueOwner => (v.hidden ? "hidden" : v.user_id ? "yours" : "shared");

export function venueRow(v: ChartVenue): ChartRow {
  return {
    id: v.id,
    cells: {
      name: textCell(v.name),
      region: textCell(v.region),
      height: numCell(v.elevation_m, `${v.elevation_m} m`),
      sessions: numCell(v.sessions),
      // Home first when sorted from the top.
      home: numCell(v.home ? 0 : 1),
      owner: textCell(OWNER_LABELS[ownerOf(v)]),
      remove: textCell(ownerOf(v)),
      // A venue with no position has no forecast, so it says so. Sorted north to south.
      position:
        v.latitude === null || v.longitude === null
          ? { text: "None, so no forecast", sort: 999 }
          : { text: `${v.latitude.toFixed(3)}, ${v.longitude.toFixed(3)}`, sort: -v.latitude },
    },
  };
}

export type VenueFilters = { text: string; owners: VenueOwner[] };
export const NO_FILTERS: VenueFilters = { text: "", owners: [] };

export const filterCount = (f: VenueFilters): number => [f.text.trim() !== "", f.owners.length > 0].filter(Boolean).length;

/** Whether a venue passes the filters. Hidden ones show only when Hidden is ticked. */
export function matches(v: ChartVenue, f: VenueFilters): boolean {
  const text = f.text.trim().toLowerCase();
  if (text && !`${v.name} ${v.region ?? ""}`.toLowerCase().includes(text)) return false;
  const owner = ownerOf(v);
  return f.owners.length > 0 ? f.owners.includes(owner) : owner !== "hidden";
}
