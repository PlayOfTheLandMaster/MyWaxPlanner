// Quick add on Wax box (the UX plan's 3.4, layout 4): a search at the top of
// the box, one tap on a shared wax to add it, into the named box that is open.
// The page and its action share these rules.

/** Wax box's address with its search, the open named box and the waxes just added. */
export function boxHref({ q = "", box = "", added = [] }: { q?: string; box?: string; added?: string[] }): string {
  const params = new URLSearchParams();
  if (q.trim()) params.set("q", q.trim());
  if (box) params.set("box", box);
  for (const id of added) params.append("added", id);
  const qs = params.toString();
  return qs ? `/wax-box?${qs}` : "/wax-box";
}

/**
 * A group's order: A to Z, with discontinued waxes at its foot (the owner's
 * "clearly marked but not in the way"). The grey Discontinued line stays.
 */
export function boxOrder<T extends { discontinued: boolean; product: { name: string; brand: { name: string } } }>(rows: T[]): T[] {
  const name = (r: T) => `${r.product.brand.name} ${r.product.name}`;
  return [...rows].sort((a, b) => Number(a.discontinued) - Number(b.discontinued) || name(a).localeCompare(name(b)));
}

/**
 * Which shared-list waxes a + may add: with no named box open, those not in the
 * wax box; with one open, those not in that box, so a wax already owned can be
 * put in it from the same list (its box row is kept, amount and notes too).
 */
export function addable(owned: Map<string, string>, openBox: Set<string> | null): Set<string> {
  // owned: product id → user_products id. Returns the product ids to leave out.
  if (!openBox) return new Set(owned.keys());
  return new Set([...owned].filter(([, boxRow]) => openBox.has(boxRow)).map(([product]) => product));
}
