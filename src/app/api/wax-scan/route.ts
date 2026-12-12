// Scan a group of waxes: the photo comes in, the rows for the confirm screen go
// out. Nothing is saved here; the skier confirms each wax first (scan/actions.ts).
// A route rather than a server action because a photo is larger than a server
// action takes by default.

import { createClient } from "@/lib/supabase/server";
import { CATEGORY_GROUPS } from "@/lib/catalogue/labels";
import { loadBox, loadProducts, loadSnowRanges } from "@/lib/wax-box/load";
import { scanAvailable } from "@/lib/wax-scan/available";
import { readPhoto, ScanError, type PhotoType } from "@/lib/wax-scan/claude";
import { matchAll } from "@/lib/wax-scan/match";
import type { ScanGroup } from "@/lib/wax-scan/read";
import { scanRows } from "@/lib/wax-scan/rows";

// Reading a photo of a dozen labels takes the AI a while.
export const maxDuration = 120;

const TYPES: PhotoType[] = ["image/jpeg", "image/png", "image/webp"];
// The screen shrinks a photo to about half a megabyte first; this is the outer limit.
const MAX_BYTES = 4 * 1024 * 1024;

const refuse = (status: number, error: string) => Response.json({ error }, { status, headers: { "Cache-Control": "no-store" } });

export async function POST(request: Request) {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) return refuse(401, "Sign in again, then try once more.");
  if (!(await scanAvailable(supabase))) return refuse(403, "Scanning waxes is not switched on for this account.");

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return refuse(400, "The photo did not arrive. Try again.");
  }
  const group: ScanGroup | null = form.get("group") === "glide" ? "glide" : form.get("group") === "grip" ? "grip" : null;
  if (!group) return refuse(400, "Choose glide or grip first.");
  const photo = form.get("photo");
  if (!(photo instanceof File) || photo.size === 0) return refuse(400, "Take or choose a photo first.");
  if (photo.size > MAX_BYTES) return refuse(413, "That photo is too large. Try again: the app shrinks it before sending.");
  const type = TYPES.find((t) => t === photo.type);
  if (!type) return refuse(415, "Use a JPEG, PNG or WebP photo.");

  const categories: string[] = CATEGORY_GROUPS.find((g) => g.key === group)?.categories ?? [];
  const [products, box, ranges] = await Promise.all([loadProducts(supabase), loadBox(supabase), loadSnowRanges(supabase)]);
  const pool = products.filter((p) => categories.includes(p.category));
  const brands = [...new Set(pool.map((p) => p.brand.name))].sort();

  let reads;
  try {
    reads = await readPhoto(Buffer.from(await photo.arrayBuffer()).toString("base64"), type, group, brands);
  } catch (e) {
    return refuse(502, e instanceof ScanError ? e.message : "Something went wrong reading the photo. Try again.");
  }

  const ownIron = new Map([...ranges].map(([id, r]) => [id, r.iron_temp_c]));
  const rows = scanRows(matchAll(reads, pool), group, new Set(box.map((b) => b.product.id)), ownIron);
  return Response.json({ rows }, { headers: { "Cache-Control": "no-store" } });
}
