// The shopping list (review item 22, the owner's choice of what is on it):
// every wax in the box marked Empty or Low, the empty ones first. Nothing is
// guessed from the forecast or the plans; the owner chose the box's own marks.

type Listed = { amount_left: string; product: { name: string; brand: { name: string } } };

const nameOf = (r: Listed) => `${r.product.brand.name} ${r.product.name}`;

/** The waxes to buy, split into Empty and Low, each in name order. */
export function shoppingList<T extends Listed>(rows: T[]): { empty: T[]; low: T[] } {
  const byName = (a: T, b: T) => nameOf(a).localeCompare(nameOf(b));
  return {
    empty: rows.filter((r) => r.amount_left === "empty").sort(byName),
    low: rows.filter((r) => r.amount_left === "low").sort(byName),
  };
}

/** The line under Shopping list on Wax box. */
export function shoppingSummary(count: number): string {
  if (count === 0) return "Nothing low or empty";
  return `${count} ${count === 1 ? "wax" : "waxes"} low or empty`;
}
