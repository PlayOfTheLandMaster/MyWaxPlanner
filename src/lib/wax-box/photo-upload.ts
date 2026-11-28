// A wax container's photo, from the browser to a private bucket, shrunk to
// about 1200 px first (so the list's thumbnails stay light). A skier's own
// photo goes to wax-photos under their own folder (a wax's Photo card, Add a
// wax); a shared wax's picture for everyone goes to catalogue-photos under the
// wax's id, which only an admin may write. The buckets' policies insist on both.

import { createClient } from "@/lib/supabase/client";
import { exifOrientation, orientedDraw } from "./orientation";

export const PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp", "image/heic", "image/heif"];
const LONGEST = 1200;

/** Uploads to <userId>/<folder>/<random>.jpg and returns the key, or an error to show. */
export function uploadWaxPhoto(file: File, userId: string, folder: string): Promise<{ path: string } | { error: string }> {
  return put("wax-photos", `${userId}/${folder}`, file, "photo");
}

/**
 * A shared wax's picture, which only an admin may upload (the bucket's policies
 * say so): <productId>/<random>.jpg in catalogue-photos.
 */
export function uploadCataloguePhoto(file: File, productId: string): Promise<{ path: string } | { error: string }> {
  return put("catalogue-photos", productId, file, "picture");
}

/** A skier's photo, or the account holder's ("me"): <userId>/<who>/<random>.jpg in skier-photos. */
export function uploadSkierPhoto(file: File, userId: string, who: string): Promise<{ path: string } | { error: string }> {
  return put("skier-photos", `${userId}/${who}`, file, "photo");
}

/** Removes an uploaded skier photo that ended up unused. */
export async function discardSkierPhoto(path: string) {
  await createClient().storage.from("skier-photos").remove([path]);
}

/** Removes an uploaded picture for everyone that ended up unused. */
export async function discardCataloguePhoto(path: string) {
  await createClient().storage.from("catalogue-photos").remove([path]);
}

async function put(bucket: string, folder: string, file: File, word: string): Promise<{ path: string } | { error: string }> {
  if (!PHOTO_TYPES.includes(file.type) && !/\.(heic|heif)$/i.test(file.name)) return { error: "Only JPEG, PNG, WebP or HEIC photos." };
  const small = await shrink(file);
  const blob = small ?? file;
  if (blob.size > 10 * 1024 * 1024) return { error: `That ${word} is over 10 MB.` };
  const ext = small ? "jpg" : file.name.split(".").pop()?.toLowerCase().replace(/[^a-z0-9]/g, "") || "jpg";
  const path = `${folder}/${crypto.randomUUID()}.${ext}`;
  const up = await createClient()
    .storage.from(bucket)
    .upload(path, blob, { contentType: small ? "image/jpeg" : file.type || "image/jpeg" });
  if (up.error) return { error: `Could not upload the ${word}: ${up.error.message}` };
  return { path };
}

/** Removes an uploaded photo that ended up unused. */
export async function discardWaxPhoto(path: string) {
  await createClient().storage.from("wax-photos").remove([path]);
}

// A 2 × 1 JPEG tagged "turn 90°": if this browser hands it back 1 × 2, it turns
// photos itself and the app must not turn them again.
const PROBE =
  "/9j/4AAQSkZJRgABAQAAAQABAAD/4QAiRXhpZgAATU0AKgAAAAgAAQESAAMAAAABAAYAAAAAAAD/2wBDABALDA4MChAODQ4SERATGCgaGBYWGDEjJR0oOjM9PDkzODdASFxOQERXRTc4UG1RV19iZ2hnPk1xeXBkeFxlZ2P/2wBDARESEhgVGC8aGi9jQjhCY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2P/wAARCAABAAIDASIAAhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/8QAHwEAAwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoL/8QAtREAAgECBAQDBAcFBAQAAQJ3AAECAxEEBSExBhJBUQdhcRMiMoEIFEKRobHBCSMzUvAVYnLRChYkNOEl8RcYGRomJygpKjU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4uPk5ebn6Onq8vP09fb3+Pn6/9oADAMBAAIRAxEAPwDFoooryz7w/9k=";

let turnsItself: Promise<boolean> | null = null;
function browserTurnsPhotos(): Promise<boolean> {
  turnsItself ??= (async () => {
    try {
      const bytes = Uint8Array.from(atob(PROBE), (c) => c.charCodeAt(0));
      const bitmap = await createImageBitmap(new Blob([bytes], { type: "image/jpeg" }), { imageOrientation: "from-image" });
      const turned = bitmap.width === 1 && bitmap.height === 2;
      bitmap.close();
      return turned;
    } catch {
      return true; // cannot tell: leave the photo as the browser draws it
    }
  })();
  return turnsItself;
}

/**
 * The photo as an upright JPEG no longer than LONGEST px, or null if the
 * browser cannot read it (then the original goes up, tag and all, and every
 * browser shows that one the right way up).
 */
async function shrink(file: File): Promise<Blob | null> {
  try {
    const [bitmap, tag, turns] = await Promise.all([
      createImageBitmap(file, { imageOrientation: "from-image" }),
      file.slice(0, 256 * 1024).arrayBuffer().then((b) => exifOrientation(new Uint8Array(b))),
      browserTurnsPhotos(),
    ]);
    const scale = Math.min(1, LONGEST / Math.max(bitmap.width, bitmap.height));
    const w = Math.round(bitmap.width * scale);
    const h = Math.round(bitmap.height * scale);
    const draw = orientedDraw(turns ? 1 : tag, w, h);
    const canvas = document.createElement("canvas");
    canvas.width = draw.width;
    canvas.height = draw.height;
    const ctx = canvas.getContext("2d");
    ctx?.setTransform(...draw.transform);
    ctx?.drawImage(bitmap, 0, 0, w, h);
    bitmap.close();
    return await new Promise((resolve) => canvas.toBlob((b) => resolve(b), "image/jpeg", 0.85));
  } catch {
    return null;
  }
}
