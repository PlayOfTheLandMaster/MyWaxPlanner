// Finding a shop's customer from what is typed in a Customer ID box: part of a
// name, or part of the ID itself. Pure, so it is tested; the box and the server
// both use it, and so agree.

export type ShopCustomer = { id: string; name: string; customer_id: string | null; /** "waxed Dec 27", where a list says so. */ last?: string };

const plain = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().trim();

/**
 * Customers whose name has every word typed, or whose ID has it in it, ignoring
 * capitals and accents. The ID typed in full comes first, then names with a
 * word starting that way, then the rest, each A to Z.
 */
export function findCustomers<T extends ShopCustomer>(customers: T[], typed: string): T[] {
  const key = plain(typed);
  if (!key) return [];
  const words = key.split(/\s+/);
  const rank = (c: T): number | null => {
    const id = plain(c.customer_id ?? "");
    if (id === key) return 0;
    const name = plain(c.name);
    const parts = name.split(/[\s'’-]+/);
    if (words.every((w) => parts.some((p) => p.startsWith(w)))) return 1;
    return words.every((w) => name.includes(w)) || id.includes(key) ? 2 : null;
  };
  return customers
    .map((c) => ({ c, r: rank(c) }))
    .filter((x): x is { c: T; r: number } => x.r !== null)
    .sort((a, b) => a.r - b.r || a.c.name.localeCompare(b.c.name))
    .map((x) => x.c);
}

/** Whether what was typed could be a new Customer ID: a name typed in the box must never be saved as one. */
export const looksLikeId = (typed: string) => /\d/.test(typed);
