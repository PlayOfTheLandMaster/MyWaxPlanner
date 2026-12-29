import type { SessionInitial } from "../session-form";

/** A fresh session for now at a venue (none for a job not skied yet), nothing else chosen. */
export function blankAt(venueId: string | null): SessionInitial {
  return {
    occurred_at: new Date().toISOString(),
    status: "planned",
    technique: "",
    ski_id: null,
    mode: "recreational",
    venue_id: venueId,
    event_name: null,
    event_distance_km: null,
    event_result: null,
    finish_notes: null,
    finish_tags: [],
    glide_rating: null,
    grip_rating: null,
    durability_rating: null,
    durability_km: null,
    durability_hours: null,
    kick_feel: null,
    notes: null,
    actual: null,
    layers: [],
  };
}
