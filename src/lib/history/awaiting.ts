// Wax jobs recorded as waxed, not skied yet (the owner's request). Pure, so
// the Sessions tab's rule can be tested.

/**
 * The ones still on the skis: a job drops off once its pair was waxed again
 * later (only the latest wax is on the skis; the owner's call). A job with no
 * pair cannot be re-waxed, so it stays until it is skied or deleted.
 */
export function stillOnSkis<T extends { id: string; ski_id: string | null; waxed_at: string | null }>(
  awaiting: T[],
  waxings: { id: string; ski_id: string | null; waxed_at: string | null }[],
): T[] {
  return awaiting.filter(
    (a) =>
      !a.ski_id ||
      !a.waxed_at ||
      !waxings.some((w) => w.id !== a.id && w.ski_id === a.ski_id && w.waxed_at !== null && w.waxed_at > a.waxed_at!),
  );
}
