import type { SupabaseClient } from "@supabase/supabase-js";
import { withFallback } from "./thumb-fallback";

/**
 * Short-lived links to photos in a private bucket, by storage key.
 *
 * With `thumb`, each link is to a small square copy (thumb × thumb pixels,
 * cropped to fill) that Supabase's image transformation makes on request
 * (Pro plan). A list of 20 waxes once downloaded every phone photo at full
 * size, about 440 KB each, to show them 56 px wide, and the wax box crawled.
 * Transformed links can only be signed one at a time; they are signed in
 * parallel, and each carries its original's link as a fallback (ThumbImg).
 * Without `thumb`: the original, all signed in one call.
 */
export async function signedPhotoUrls(
  supabase: SupabaseClient,
  bucket: string,
  paths: (string | null | undefined)[],
  thumb?: number,
): Promise<Map<string, string>> {
  const keys = [...new Set(paths.filter((p): p is string => Boolean(p)))];
  if (keys.length === 0) return new Map();
  const store = supabase.storage.from(bucket);
  if (!thumb) {
    const { data } = await store.createSignedUrls(keys, 3600);
    return new Map((data ?? []).filter((d) => d.path && d.signedUrl).map((d) => [d.path as string, d.signedUrl as string]));
  }
  // The originals too, in one call: the resizer refuses a burst ("Too many
  // requests"), and ThumbImg then shows the original instead of a blank square.
  const [signed, originals] = await Promise.all([
    Promise.all(
      keys.map(async (key) => {
        const { data } = await store.createSignedUrl(key, 3600, { transform: { width: thumb, height: thumb, resize: "cover", quality: 70 } });
        return [key, data?.signedUrl] as const;
      }),
    ),
    store.createSignedUrls(keys, 3600),
  ]);
  const full = new Map((originals.data ?? []).filter((d) => d.path && d.signedUrl).map((d) => [d.path as string, d.signedUrl as string]));
  return new Map(
    keys
      .map((key) => {
        const small = signed.find(([k]) => k === key)?.[1];
        // No thumbnail link at all: the original alone.
        return [key, small ? withFallback(small, full.get(key)) : full.get(key)] as const;
      })
      .filter((s): s is readonly [string, string] => Boolean(s[1])),
  );
}
