// A wax container's photo, from the browser to a private bucket, shrunk to
// about 1200 px first (so the list's thumbnails stay light). A skier's own
// photo goes to wax-photos under their own folder (a wax's Photo card, Add a
// wax); a shared wax's picture for everyone goes to catalogue-photos under the
// wax's id, which only an admin may write. The buckets' policies insist on both.

import { createClient } from "@/lib/supabase/client";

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

/** The photo as a JPEG no longer than LONGEST px, or null if the browser cannot read it (then the original goes up). */
async function shrink(file: File): Promise<Blob | null> {
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, LONGEST / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext("2d")?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    return await new Promise((resolve) => canvas.toBlob((b) => resolve(b), "image/jpeg", 0.85));
  } catch {
    return null;
  }
}
