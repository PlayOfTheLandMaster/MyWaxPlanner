// Whether a place is in Canada, for choosing its weather model (forecast.ts).
// A venue's region is free text ("Canmore, AB"), so the position decides.

/**
 * Canada's outline, [longitude, latitude], coarse: within about 20 km of the
 * border. Either country's model covers both sides that close, so a place on
 * the wrong side still gets a sensible forecast.
 */
const OUTLINE: [number, number][] = [
  // The Arctic, then down the Alaska border
  [-141, 84], [-141, 60.3], [-137.5, 58.9], [-135.5, 59.7], [-133.4, 58.4], [-131.8, 56.6], [-130.1, 56], [-130.3, 54.7],
  // The Pacific, round Vancouver Island, then the 49th parallel
  [-134, 54.6], [-134, 51.5], [-126, 48.4], [-123.5, 48.25], [-123.2, 48.7], [-123.3, 49], [-95.15, 49],
  // Lake of the Woods, Lake Superior, Sault Ste. Marie
  [-94.6, 48.7], [-93, 48.55], [-91.4, 48.07], [-89.6, 48], [-88.4, 48.3], [-84.9, 46.9], [-84.4, 46.5], [-83.6, 45.8],
  // Lake Huron, Windsor, Lakes Erie and Ontario
  [-82.5, 45.3], [-82.4, 43], [-83.1, 42.25], [-82.7, 41.7], [-79, 42.7], [-79.05, 43.3], [-76.8, 43.6], [-75, 45],
  // The 45th parallel, Quebec and New Brunswick against Maine, the Atlantic
  [-71.5, 45], [-70.3, 45.9], [-70, 46.7], [-69.2, 47.45], [-68.3, 47.35], [-67.8, 47.07], [-67.8, 45.7], [-67, 44.8], [-66, 43],
  [-52, 46], [-52, 55], [-64, 61], [-58, 75], [-60, 84],
];

export function inCanada(latitude: number, longitude: number): boolean {
  let inside = false;
  for (let i = 0, j = OUTLINE.length - 1; i < OUTLINE.length; j = i++) {
    const [xi, yi] = OUTLINE[i];
    const [xj, yj] = OUTLINE[j];
    if (yi > latitude !== yj > latitude && longitude < ((xj - xi) * (latitude - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}
