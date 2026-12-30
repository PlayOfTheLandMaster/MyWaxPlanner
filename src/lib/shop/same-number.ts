// A Transaction number typed twice (the owner's yes, 30 December 2026). One sale
// can cover two pairs, or a family, so a number is not unique: the same customer
// again is let through, and another customer's is a question, not a refusal.
// Pure, so it is tested; transaction-no.ts reads the wax jobs.

export type NumberedJob = { id: string; skier_id: string | null; name: string | null; at: string };

/** The other customer's wax job to ask about, the latest one; null when there is nothing to ask. */
export function clashing(jobs: NumberedJob[], mine: { jobId: string | null; skierId: string | null }): NumberedJob | null {
  // This job already has the number (an edit that leaves it alone), or this customer does (a second pair).
  if (jobs.some((j) => j.id === mine.jobId || j.skier_id === mine.skierId)) return null;
  return [...jobs].sort((a, b) => Date.parse(b.at) - Date.parse(a.at))[0] ?? null;
}

export function clashWords(value: string, job: NumberedJob, timeZone: string): string {
  const day = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", timeZone }).format(new Date(job.at));
  return `Not saved yet. Transaction ${value} is already on a wax job for ${job.skier_id ? (job.name ?? "another customer") : "yourself"}, ${day}. Change the number, or use it anyway if they share a receipt.`;
}

/** Whether "Use it anyway" was tapped for this very number: one changed since is asked about again. */
export const allowed = (value: string, given: FormDataEntryValue | null) => typeof given === "string" && given.trim().toLowerCase() === value.toLowerCase();
