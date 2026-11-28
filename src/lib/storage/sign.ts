import type { SupabaseClient } from "@supabase/supabase-js";

/**
 * Short-lived links to photos in a private bucket, by storage key.
 *
 * With `thumb`, each link is to a small square copy (thumb × thumb pixels,
 * cropped to fill) that Supabase's image transformation makes on request
 * (Pro plan). A list of 20 waxes once downloaded every phone photo at full
 * size, about 440 KB each, to show them 56 px wide, and the wax box crawled.
 * Transformed links can only be signed one at a time; they are signed in
 * parallel. Without `thumb`: the original, all signed in one call.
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
  const signed = await Promise.all(
    keys.map(async (key) => {
      const { data } = await store.createSignedUrl(key, 3600, { transform: { width: thumb, height: thumb, resize: "cover", quality: 70 } });
      return [key, data?.signedUrl] as const;
    }),
  );
  return new Map(signed.filter((s): s is readonly [string, string] => Boolean(s[1])));
}
