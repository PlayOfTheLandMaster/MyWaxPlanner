// Which way up a photo goes. Cameras store pixels as the sensor saw them and
// add an EXIF "Orientation" tag (1–8) saying how to turn them. Shrinking a
// photo on a canvas drops the tag, so the turn must be baked into the pixels.
// Some browsers' createImageBitmap applies the tag and some (WebKit, which is
// every browser on an iPad) have ignored it: the owner's photos came out
// sideways "sometimes", whenever the iPad was not held the camera's way.

/** The EXIF orientation of a JPEG (1–8), or 1 when it has none or is not a JPEG. */
export function exifOrientation(bytes: Uint8Array): number {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (view.byteLength < 4 || view.getUint16(0) !== 0xffd8) return 1;
  let at = 2;
  while (at + 4 <= view.byteLength) {
    const marker = view.getUint16(at);
    if ((marker & 0xff00) !== 0xff00) return 1;
    const size = view.getUint16(at + 2);
    if (marker === 0xffda) return 1; // image data begins: no EXIF before it
    if (marker === 0xffe1 && at + 10 <= view.byteLength && view.getUint32(at + 4) === 0x45786966) {
      const tiff = at + 10; // after "Exif\0\0"
      if (tiff + 8 > view.byteLength) return 1;
      const little = view.getUint16(tiff) === 0x4949;
      const ifd = tiff + view.getUint32(tiff + 4, little);
      if (ifd + 2 > view.byteLength) return 1;
      const count = view.getUint16(ifd, little);
      for (let i = 0; i < count; i++) {
        const entry = ifd + 2 + i * 12;
        if (entry + 10 > view.byteLength) return 1;
        if (view.getUint16(entry, little) === 0x0112) {
          const o = view.getUint16(entry + 8, little);
          return o >= 1 && o <= 8 ? o : 1;
        }
      }
      return 1;
    }
    at += 2 + size;
  }
  return 1;
}

/**
 * How to draw a w × h picture so that orientation `o` comes out upright: the
 * canvas size and the transform to set before drawing it at (0, 0, w, h).
 */
export function orientedDraw(o: number, w: number, h: number) {
  const sideways = o >= 5 && o <= 8;
  const transforms: Record<number, [number, number, number, number, number, number]> = {
    1: [1, 0, 0, 1, 0, 0],
    2: [-1, 0, 0, 1, w, 0],
    3: [-1, 0, 0, -1, w, h],
    4: [1, 0, 0, -1, 0, h],
    5: [0, 1, 1, 0, 0, 0],
    6: [0, 1, -1, 0, h, 0],
    7: [0, -1, -1, 0, h, w],
    8: [0, -1, 1, 0, 0, w],
  };
  return { width: sideways ? h : w, height: sideways ? w : h, transform: transforms[o] ?? transforms[1] };
}
