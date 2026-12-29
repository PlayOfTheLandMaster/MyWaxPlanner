// A shop waxes for customers, not skiers (the owner's request, 29 December
// 2026). Every other account keeps "skier". One rule for every screen, so a
// sentence is written once, with "skier" in it. Pure, so it is tested.

/** The sentence as this account should read it. */
export function sayFor(shop: boolean, text: string): string {
  return shop ? text.replace(/\bskier(?=s?\b)/g, "customer").replace(/\bSkier(?=s?\b)/g, "Customer") : text;
}

/** A back link's words: a shop has one page for its customers where others have Team and organizations. */
export function backLabelFor(shop: boolean, label: string): string {
  if (!shop) return label;
  return label === "Team" || label === "Organization" || label === "Organizations" ? "Customers" : sayFor(true, label);
}
