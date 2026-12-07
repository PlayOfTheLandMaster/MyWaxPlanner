// The short "How did it go?" card: what it may contain. Pure, so it can be
// tested; the action that saves it is in app/(app)/history/actions.ts.

import { KICK_FEELS, TRACK_FEELS, type KickFeel, type TrackFeel } from "./vocab";

export type RatingInput = {
  glide_rating: number | null;
  grip_rating: number | null;
  /** How well the wax lasted, 1 to 5 (the owner's call: one more row on the card). */
  durability_rating: number | null;
  kick_feel: KickFeel | null;
  /** Optional: glide faster, or grip best, in the track or out of it. Grip is classic only. */
  glide_track: TrackFeel | null;
  grip_track: TrackFeel | null;
  notes: string | null;
  /** "forecast": the forecast becomes the actual conditions. "different": the card's snow questions do. */
  snow: "forecast" | "different" | null;
  /** "changed": the card's own wax pull-downs say what was swapped or skipped. */
  waxed: "planned" | "changed" | null;
};

export type RatingResult = { rating: RatingInput; error?: undefined } | { rating?: undefined; error: string };

const oneToFive = (v: FormDataEntryValue | null): number | null | "invalid" => {
  const s = typeof v === "string" ? v.trim() : "";
  if (s === "") return null;
  const n = Number(s);
  return Number.isInteger(n) && n >= 1 && n <= 5 ? n : "invalid";
};

export function readRating(form: FormData, classic: boolean): RatingResult {
  const glide = oneToFive(form.get("glide_rating"));
  const grip = classic ? oneToFive(form.get("grip_rating")) : null;
  const lasted = oneToFive(form.get("durability_rating"));
  if (glide === "invalid" || grip === "invalid" || lasted === "invalid") return { error: "Ratings go from 1 to 5." };

  const kickRaw = classic ? String(form.get("kick_feel") ?? "") : "";
  const kick = (KICK_FEELS as readonly string[]).includes(kickRaw) ? (kickRaw as KickFeel) : null;
  const where = (v: FormDataEntryValue | null): TrackFeel | null =>
    (TRACK_FEELS as readonly string[]).includes(String(v ?? "")) ? (String(v) as TrackFeel) : null;

  // A rating is what makes the session done, so the card needs at least one.
  if (glide === null && grip === null && kick === null) {
    return { error: classic ? "Rate the glide, the grip or the kick." : "Rate the glide." };
  }

  const snow = String(form.get("snow") ?? "");
  const waxed = String(form.get("waxed") ?? "");
  const notes = String(form.get("notes") ?? "").trim();

  return {
    rating: {
      glide_rating: glide,
      grip_rating: grip,
      durability_rating: lasted,
      kick_feel: kick,
      glide_track: where(form.get("glide_track")),
      grip_track: classic ? where(form.get("grip_track")) : null,
      notes: notes === "" ? null : notes,
      snow: snow === "forecast" || snow === "different" ? snow : null,
      waxed: waxed === "planned" || waxed === "changed" ? waxed : null,
    },
  };
}

/**
 * Where to go after saving: Today, always. A rated session is done; looking
 * at it again is History's job (the owner's call). Changed waxes and
 * different snow are both answered on the rating card itself, so nothing
 * leads on to the full form.
 */
export function afterRating(id?: string): string {
  // The session just rated rides along, so Today can offer the next one from its day.
  return id ? `/?saved=rated&rated=${encodeURIComponent(id)}` : "/?saved=rated";
}
