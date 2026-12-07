// Waxes that go on with an iron: solid and powder glide waxes (fluorocarbon
// included), top coats and grip base binders. Liquids, pastes, sprays, kick
// waxes and klisters are not, so they are never asked for an iron temperature.
// A wax of an ironed type that is a liquid (Vauhti's HF Mid, filed under
// Fluorocarbon) is not ironed either: the engine wipes a liquid on.
export const IRONED_CATEGORIES = new Set(["hydrocarbon", "synthetic", "powder", "fluorocarbon", "top_coat", "base_prep", "binder"]);

export function isIroned(category: string, form: string | null | undefined): boolean {
  return IRONED_CATEGORIES.has(category) && form !== "liquid";
}
