// History's Glide waxes and Grip waxes (the owner's request, 31 December 2026):
// one column held both, glide first, and nothing said which was which. Pure, so it is tested.

export type ZoneLayer = {
  session_id: string;
  zone: "glide" | "grip";
  position: number;
  custom_product: string | null;
  product: { name: string; brand: { name: string } | null } | null;
};
export type ZoneWaxes = { glide: string; grip: string };

/** Each session's waxes by zone, in the order they went on: "Swix PS8 Red · Rex Blue". */
export function byZone(layers: ZoneLayer[]): Map<string, ZoneWaxes> {
  const out = new Map<string, ZoneWaxes>();
  for (const l of [...layers].sort((a, b) => a.position - b.position)) {
    const name = l.product ? [l.product.brand?.name, l.product.name].filter(Boolean).join(" ") : l.custom_product?.trim();
    if (!name) continue;
    const w = out.get(l.session_id) ?? { glide: "", grip: "" };
    w[l.zone] = w[l.zone] ? `${w[l.zone]} · ${name}` : name;
    out.set(l.session_id, w);
  }
  return out;
}
