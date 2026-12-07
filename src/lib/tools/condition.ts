/**
 * Whether a ticked tool counts as owned when the app writes a plan. A tool
 * marked "Needs replacing" does not: the plan once told a skier to iron a wax
 * in with the iron they had marked as needing replacing, and the condition
 * they chose was never read (the workflow review). It is then named as
 * missing, as a tool not ticked is. Worn still works, so it still counts; no
 * condition chosen counts as working.
 */
export function usableTool(condition: string | null | undefined): boolean {
  return condition !== "replace";
}
