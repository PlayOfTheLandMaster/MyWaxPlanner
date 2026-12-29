// The skiers' answers as History shows them: the latest answer per wax job.
// Pure; the History page and its spreadsheet read the rows, then this.

export type SkierAnswer = { glide: number; grip: number | null; comment: string | null; /** Where they skied and the weather then, when a scanned label's rating says. */ place?: string | null; snow?: number | null; air?: number | null };
type AnswerRow = SkierAnswer & { session_id: string; created_at: string };

/** Each wax job's latest answer (a job asked again keeps the newest). */
export function latestAnswers(rows: AnswerRow[]): Map<string, SkierAnswer> {
  const byJob = new Map<string, AnswerRow>();
  for (const r of rows) {
    const had = byJob.get(r.session_id);
    if (!had || r.created_at > had.created_at) byJob.set(r.session_id, r);
  }
  return new Map([...byJob].map(([id, r]) => [id, { glide: r.glide, grip: r.grip, comment: r.comment }]));
}
