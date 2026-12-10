// An organization's logo, in the public org-logos bucket (the feedback page is
// open to people not signed in, so it is read by address, the owner's call).
// PNG, JPG or WebP, 2 MB at most; never SVG, which can carry script. The bucket
// refuses anything else too.

export const LOGO_TYPES = ["image/png", "image/jpeg", "image/webp"];
export const LOGO_MAX_BYTES = 2 * 1024 * 1024;

/** Why a picked file cannot be a logo, or null when it can. */
export function logoProblem(file: { type: string; size: number }): string | null {
  if (!LOGO_TYPES.includes(file.type)) return "Only PNG, JPG or WebP pictures (not SVG).";
  if (file.size > LOGO_MAX_BYTES) return "That picture is over 2 MB. Use a smaller one.";
  return null;
}

/** The logo's public address, from the Supabase project's address and its key in the bucket. */
export function logoUrl(base: string, path: string | null): string | null {
  if (!path) return null;
  return `${base.replace(/\/$/, "")}/storage/v1/object/public/org-logos/${path.split("/").map(encodeURIComponent).join("/")}`;
}
