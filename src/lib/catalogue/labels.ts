// The words a person sees for each stored value. Stored values stay short and
// stable (they are in CHECK constraints); these can be reworded freely.

import type {
  FluoroStatus,
  HumidityBand,
  LayerRole,
  ProductCategory,
  ProductForm,
  SnowType,
} from "./vocab";

export const CATEGORY_GROUPS: { key: string; label: string; categories: ProductCategory[] }[] = [
  {
    key: "glide",
    label: "Glide",
    categories: ["base_prep", "hydrocarbon", "synthetic", "liquid_glider", "paste_glider", "powder", "fluorocarbon", "top_coat"],
  },
  // Grip tape is in no rule, so suggestions never pick it: it stays on the ski for many outings (20261239000000).
  { key: "grip", label: "Grip", categories: ["hardwax", "klister", "binder", "grip_spray", "grip_tape"] },
  {
    key: "solvent",
    label: "Cleaners and solvents",
    // Skin care sits with the skin cleaners (the owner's call); matches products.category_group (20261227000000).
    categories: ["base_cleaner", "wax_remover", "fluoro_remover", "skin_cleaner", "skin_care", "citrus_solvent"],
  },
  {
    key: "consumable",
    label: "Consumables",
    categories: ["fibertex", "fiberlene", "cork", "sandpaper", "structure_insert"],
  },
];

export const CATEGORY_LABELS: Record<ProductCategory, string> = {
  base_prep: "Base / prep wax",
  hydrocarbon: "Hydrocarbon (conventional) paraffin",
  synthetic: "Synthetic / fluoro-free performance wax",
  liquid_glider: "Liquid glide",
  paste_glider: "Paste glider",
  powder: "Powder",
  fluorocarbon: "Fluorocarbon (fluoro wax)",
  top_coat: "Top coat / spray",
  hardwax: "Hardwax",
  klister: "Klister",
  binder: "Binder (hardwax binder or base klister)",
  grip_spray: "Grip spray / liquid",
  grip_tape: "Grip tape",
  skin_care: "Skin care (skin wax or spray)",
  base_cleaner: "Base cleaner",
  wax_remover: "Wax remover",
  fluoro_remover: "Fluoro remover",
  skin_cleaner: "Skin cleaner",
  citrus_solvent: "Citrus solvent",
  fibertex: "Fibertex",
  fiberlene: "Fiberlene",
  cork: "Cork",
  sandpaper: "Sandpaper",
  structure_insert: "Structure tool insert",
};

export const FORM_LABELS: Record<ProductForm, string> = {
  block: "Block / bar",
  liquid: "Liquid",
  spray: "Spray",
  paste: "Paste",
  powder: "Powder",
  tube: "Tube",
  gel: "Gel",
  sheet: "Sheet",
  roll: "Roll",
  insert: "Insert",
  other: "Other",
};

export const SNOW_TYPE_LABELS: Record<SnowType, string> = {
  falling: "Falling / fresh, covering the tracks",
  fresh_set: "Fresh, freshly set",
  fine_grained: "Fine-grained, older",
  transformed: "Transformed / coarse-grained",
  icy: "Icy / glazed",
  wet: "Wet / corn",
  dirty: "Dirty / pollen",
  man_made: "Man-made",
};

/**
 * One line on what each snow type looks and feels like, so every skier picks
 * the same one for the same snow (the owner's request, 8 December). Shown
 * under the Snow type pull-down and in Learn → Glossary as "Snow type: …".
 * Plain words, no maker names; a test checks there is one for every type.
 */
export const SNOW_TYPE_HELP: Record<SnowType, string> = {
  falling: "Snow falling now, or fallen since the track was set: sharp, fresh crystals that wear a soft wax quickly.",
  fresh_set: "New snow from the last day or two, groomed and settled. The crystals are still sharp but the track is firm.",
  fine_grained: "Older snow, packed into small, fine grains, that has not thawed and refrozen. Typical mid-winter grooming.",
  transformed: "Old snow that has thawed and refrozen: coarse, round grains, often crusty or sugary in the morning.",
  icy: "Hard, polished or frozen track. A pole tip skids rather than sinks in.",
  wet: "Snow with water in it, or spring corn: soft, heavy or slushy, and it packs into a wet ball.",
  dirty: "Snow with dirt, pollen, needles or soot in it, usually late in the season. It dulls glide fast.",
  man_made: "Machine-made snow: small, hard, icy grains that are abrasive and wear wax fast.",
};

export const HUMIDITY_LABELS: Record<HumidityBand, string> = {
  dry: "Dry",
  mid: "Mid",
  wet: "Wet",
};

export const LAYER_ROLE_LABELS: Record<LayerRole, string> = {
  cleaning: "Cleaning",
  base: "Base layer",
  temperature: "Temperature wax",
  top_coat: "Top coat",
  powder: "Powder",
  binder: "Grip binder",
  kick: "Kick layer",
  cover: "Covering layer",
  skin_care: "Skin care",
  finish: "Finish",
};

export const FLUORO_LABELS: Record<FluoroStatus, string> = {
  fluoro_free: "Fluoro-free",
  low: "Low fluoro",
  high: "High fluoro",
  unknown: "Don't know",
  not_applicable: "Does not apply",
};

export const AMOUNT_LABELS = {
  full: "Full",
  half: "Half",
  low: "Low",
  empty: "Empty",
} as const;

/** "−6 to −12 °C" (warmer end first), "−12 °C and colder", "−4 °C and warmer", or null for no range. */
export function formatRange(min: number | null, max: number | null): string | null {
  const t = (n: number) => `${n > 0 ? "+" : ""}${n}`.replace("-", "−");
  // Warmer end first ("−1 to −10 °C"), as wax packaging prints it (the owner's choice).
  if (min !== null && max !== null) return `${t(max)} to ${t(min)} °C`;
  if (max !== null) return `${t(max)} °C and colder`;
  if (min !== null) return `${t(min)} °C and warmer`;
  return null;
}

/** The range beside a wax's name in a list: the air range printed on it, else its snow range, said to be snow. Null with neither. */
export function rangeBeside(p: { published_temp_min_c: number | null; published_temp_max_c: number | null; temp_min_c: number | null; temp_max_c: number | null }): string | null {
  const snow = formatRange(p.temp_min_c, p.temp_max_c);
  return formatRange(p.published_temp_min_c, p.published_temp_max_c) ?? (snow && `${snow} snow`);
}
