// Add a wax → several at once (the workflow review): the waxes ticked on the
// shared list, kept while the skier searches again. Each search reloads the
// page, so the ticks live in the browser tab (sessionStorage) until Add.

export type Picked = { id: string; label: string };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** The most waxes added in one go: enough for any box, small enough for one insert. */
export const MAX_PICKED = 100;

/** What the tab kept, made safe: known shape, real ids, no repeats, at most MAX_PICKED. */
export function readPicked(saved: unknown): Picked[] {
  if (!Array.isArray(saved)) return [];
  const out: Picked[] = [];
  for (const p of saved) {
    if (typeof p !== "object" || p === null) continue;
    const { id, label } = p as { id?: unknown; label?: unknown };
    if (typeof id !== "string" || !UUID.test(id) || out.some((o) => o.id === id)) continue;
    out.push({ id, label: typeof label === "string" ? label.slice(0, 120) : "A wax" });
    if (out.length === MAX_PICKED) break;
  }
  return out;
}

/** The ids a form sent, checked: what the server action adds. */
export function pickedIds(values: unknown[]): string[] {
  return [...new Set(values.filter((v): v is string => typeof v === "string" && UUID.test(v)))].slice(0, MAX_PICKED);
}

export function togglePicked(list: Picked[], wax: Picked): Picked[] {
  return list.some((p) => p.id === wax.id) ? list.filter((p) => p.id !== wax.id) : [...list, wax].slice(0, MAX_PICKED);
}
