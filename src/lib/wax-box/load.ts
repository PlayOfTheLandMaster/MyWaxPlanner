import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { allRows } from "@/lib/supabase/all-rows";
import type { KnownBrand } from "@/app/(app)/wax-box/wax-form";
import type { FluoroStatus, ProductCategory, TemperatureBasis } from "@/lib/catalogue/vocab";
import type { AMOUNT_LABELS } from "@/lib/catalogue/labels";
import { applySnowRanges, type SnowRange } from "./snow-range";
import { signedPhotoUrls } from "@/lib/storage/sign";

// The wax box's reads. Every one runs through the signed-in user's client, so
// Row Level Security decides what comes back: the shared catalogue plus the
// user's own brands and waxes, and only the user's own box.

export type Product = {
  id: string;
  created_by: string | null;
  name: string;
  category: ProductCategory;
  category_group: string;
  form: string | null;
  published_temp_min_c: number | null;
  published_temp_max_c: number | null;
  temp_min_c: number | null;
  temp_max_c: number | null;
  snow_types: string[];
  humidity_bands: string[];
  layer_roles: string[];
  fluoro_status: FluoroStatus;
  iron_temp_c: number | null;
  brand: { name: string; temperature_basis: TemperatureBasis };
  /** A shared wax's picture, set by an admin: <products.id>/<file> in the catalogue-photos bucket. */
  photo_path?: string | null;
  /** The maker's own way to put it on, in plain English (MakerSteps). */
  maker_steps?: string | null;
  /** Made by its maker to go on with a wool roto brush, no iron (Swix TS Turbo). */
  roto_wool?: boolean;
  /** Its maker says to iron it in first, under the day's glide wax (Skigo FFT Graphite). */
  graphite_base?: boolean;
  /** The second range, for old or transformed snow (see lib/wax-box/old-snow.ts). */
  old_published_temp_min_c?: number | null;
  old_published_temp_max_c?: number | null;
  old_temp_min_c?: number | null;
  old_temp_max_c?: number | null;
  /** True when temp_min_c / temp_max_c are the skier's own snow range (user_snow_ranges). */
  snow_range_is_yours?: boolean;
  /** True when iron_temp_c is the skier's own, the maker giving none. */
  iron_is_yours?: boolean;
};

export type BoxRow = {
  id: string;
  amount_left: keyof typeof AMOUNT_LABELS;
  /** The skier's mark that the maker no longer sells it (20261251000000); suggestions ignore it. */
  discontinued: boolean;
  notes: string | null;
  /** Key in the private wax-photos bucket: <user_id>/<box row id>/<file>, or null. */
  photo_path: string | null;
  product: Product;
};

const PRODUCT_COLUMNS = `id, created_by, name, category, category_group, form, published_temp_min_c,
  published_temp_max_c, temp_min_c, temp_max_c, old_published_temp_min_c, old_published_temp_max_c,
  old_temp_min_c, old_temp_max_c, snow_types, humidity_bands, layer_roles,
  fluoro_status, iron_temp_c, photo_path, maker_steps, brand:brands!inner (name, temperature_basis)`;

/** The skier's own snow ranges, by wax id. Row Level Security returns only theirs. */
export async function loadSnowRanges(supabase: SupabaseClient): Promise<Map<string, SnowRange>> {
  const { data, error } = await supabase.from("user_snow_ranges").select("product_id, temp_min_c, temp_max_c, old_temp_min_c, old_temp_max_c, iron_temp_c");
  if (error) throw new Error(`Could not read your snow ranges: ${error.message}`);
  const num = (n: unknown) => (n === null || n === undefined ? null : Number(n));
  return new Map(
    (data ?? []).map((r) => [
      r.product_id as string,
      {
        temp_min_c: num(r.temp_min_c),
        temp_max_c: num(r.temp_max_c),
        old_temp_min_c: num(r.old_temp_min_c),
        old_temp_max_c: num(r.old_temp_max_c),
        iron_temp_c: num(r.iron_temp_c),
      },
    ]),
  );
}

/** Each box row's wax with the skier's own snow range applied where they have one. */
function withSnowRanges(rows: BoxRow[], ranges: Map<string, SnowRange>): BoxRow[] {
  const products = applySnowRanges(
    rows.map((r) => r.product),
    ranges,
  );
  return rows.map((r, i) => ({ ...r, product: products[i] }));
}

export async function loadBox(supabase: SupabaseClient): Promise<BoxRow[]> {
  const [{ data, error }, ranges] = await Promise.all([
    supabase
      .from("user_products")
      .select(`id, amount_left, discontinued, notes, photo_path, product:products!inner (${PRODUCT_COLUMNS})`)
      .order("created_at", { ascending: false }),
    loadSnowRanges(supabase),
  ]);
  if (error) throw new Error(`Could not read your wax box: ${error.message}`);
  return withSnowRanges((data ?? []) as unknown as BoxRow[], ranges);
}

export async function loadBoxRow(supabase: SupabaseClient, id: string): Promise<BoxRow | null> {
  const [{ data, error }, ranges] = await Promise.all([
    supabase
      .from("user_products")
      .select(`id, amount_left, discontinued, notes, photo_path, product:products!inner (${PRODUCT_COLUMNS})`)
      .eq("id", id)
      .maybeSingle(),
    loadSnowRanges(supabase),
  ]);
  if (error) {
    // An id that is not a uuid is simply not found.
    if (error.code === "22P02") return null;
    throw new Error(`Could not read the wax: ${error.message}`);
  }
  if (!data) return null;
  return withSnowRanges([data as unknown as BoxRow], ranges)[0];
}

/** Every wax the user can see, for the search on Add a wax. */
export async function loadProducts(supabase: SupabaseClient): Promise<Product[]> {
  const { data, error } = await allRows((from, to) =>
    supabase.from("products").select(PRODUCT_COLUMNS).eq("active", true).order("id").range(from, to),
  );
  if (error) throw new Error(`Could not read your waxes: ${error.message}`);
  return (data ?? []) as unknown as Product[];
}

/** Brands for the brand field's suggestions, each name once. */
export async function loadBrands(supabase: SupabaseClient): Promise<KnownBrand[]> {
  const { data } = await supabase.from("brands").select("name, temperature_basis").order("name");
  // A brand can be in the shared catalogue and typed by the user too; list it once.
  const seen = new Set<string>();
  const brands: KnownBrand[] = [];
  for (const b of data ?? []) {
    const key = b.name.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    brands.push(b);
  }
  return brands;
}

/** Short-lived links to shared waxes' pictures (catalogue-photos), by storage key; `thumb` for a small square copy. */
export function cataloguePhotoUrls(supabase: SupabaseClient, paths: (string | null | undefined)[], thumb?: number): Promise<Map<string, string>> {
  return signedPhotoUrls(supabase, "catalogue-photos", paths, thumb);
}

/** Short-lived links to the box's wax photos, by storage key; `thumb` for a small square copy. */
export function waxPhotoUrls(supabase: SupabaseClient, paths: (string | null)[], thumb?: number): Promise<Map<string, string>> {
  return signedPhotoUrls(supabase, "wax-photos", paths, thumb);
}
