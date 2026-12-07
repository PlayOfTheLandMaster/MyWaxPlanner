"use client";

import { useEffect, useRef, useState } from "react";
import { fallbackOf } from "@/lib/storage/thumb-fallback";

/**
 * A photo thumbnail that falls back to the full photo when its small copy
 * cannot be had. Supabase's image resizing answers a burst with "Too many
 * requests" (shown as a 400): on 7 December the owner's wax box asked for 20
 * thumbnails at once and about half came back refused, leaving blank squares.
 * The full photo comes from the ordinary storage link, which has no such
 * limit, so a refused thumbnail costs a bigger download, never a missing
 * picture. The full photo's link rides on the thumbnail's (`withFallback`).
 *
 * An image can fail before React has attached onError (the page's HTML loads
 * images before its JavaScript), so the effect also checks an image that has
 * already finished with nothing to show.
 */
export function ThumbImg({ src, alt, className, loading }: { src: string; alt: string; className?: string; loading?: "lazy" | "eager" }) {
  // Which link is showing, for which src: a fresh src (a re-render signs new links) starts on its thumbnail again.
  const [shown, setShown] = useState({ src, url: src });
  if (shown.src !== src) setShown({ src, url: src });
  const current = shown.src === src ? shown.url : src;
  const ref = useRef<HTMLImageElement>(null);
  const full = fallbackOf(src);
  const swap = () => {
    if (full && current !== full) setShown({ src, url: full });
  };
  useEffect(() => {
    const img = ref.current;
    if (img && img.complete && img.naturalWidth === 0) swap();
  });
  // eslint-disable-next-line @next/next/no-img-element -- a signed, short-lived URL from a private bucket
  return <img ref={ref} src={current} alt={alt} loading={loading} onError={swap} className={className} />;
}
