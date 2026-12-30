// What a place to ski is called in each country, for the venue search. The
// map (OpenStreetMap) is searched by name, so "ski" and "nordic" find little
// where the sign says skistadion or ski de fond. Each word was tried on the
// real map on 30 December 2026 and kept only where it found ski places;
// "Langlaufzentrum" in Austria, for one, found none. Pure, so it can be tested.

/** Everything the map marks as a ski area, whatever its name or language. Mostly downhill, so words are asked too. */
export const SKI_AREA_TAG = "[landuse=winter_sports]";

const ENGLISH = ["ski", "nordic", "cross country"];

/** What to ask for around a town, by country. Each is a request a second apart, so as few as will do. */
const NEARBY: Record<string, string[]> = {
  no: ["skistadion", "skisenter", "skianlegg"],
  se: ["skidstadion", "skidanläggning", SKI_AREA_TAG],
  fi: ["hiihtostadion", "hiihtokeskus", SKI_AREA_TAG],
  de: ["nordic", "langlauf", "skistadion", SKI_AREA_TAG],
  at: ["nordic", "loipe", "biathlon", SKI_AREA_TAG],
  ch: ["langlaufzentrum", "biathlon", "nordisches", "nordic", "ski de fond", SKI_AREA_TAG], // Several languages.
  fr: ["nordique", "ski de fond", SKI_AREA_TAG],
  it: ["fondo", "nordic", SKI_AREA_TAG],
  cz: ["běžecký", "lyžařský", SKI_AREA_TAG],
  ee: ["suusakeskus", "suusarada", SKI_AREA_TAG],
  pl: ["trasy biegowe", "narciarski", SKI_AREA_TAG],
  si: ["nordijski", SKI_AREA_TAG],
  jp: ["クロスカントリー", SKI_AREA_TAG],
};

/** The words to look around a town with. Canada, the United States, New Zealand and anywhere else are asked in English. */
export function nearbyWords(country: string | undefined): string[] {
  return NEARBY[country ?? ""] ?? ENGLISH;
}

/** Where "Nordic" says which part of the world, not which kind of skiing: a bible museum in Oslo led the list. */
const NORDIC_COUNTRIES = new Set(["no", "se", "fi", "dk", "is"]);
export const nordicIsAPlace = (country: string | undefined) => NORDIC_COUNTRIES.has(country ?? "");

const CROSS_COUNTRY = [
  /cross[- ]country|xc |biath?lon/i,
  /skistadion|skidstadion|langrenn|längdskid|hiihtostadion/i, // Norwegian, Swedish, Finnish
  /langlauf|loipe|nordisches? (ski)?zentrum|nordisches skizentrum/i, // German
  /ski (de fond|nordique)|(centre|domaine|site|espace|stade|foyer|chalet) nordique/i, // French
  /sci (di |del )?fondo|sci nordico|(centro|pista|stadio) (di |del )?fondo/i, // Italian
  /běžeck|suusastaadion|suusarada|biegow|tekašk[ae]|nordijski|クロスカントリー/i, // Czech, Estonian, Polish, Slovenian, Japanese
];
const SKI_AREA = /skisenter|skianlegg|skidanläggning|hiihtokeskus|skigebiet|skizentrum|station de ski|skiareál|ski areál|lyžařsk|suusakeskus|narciarsk|smučišče|smučarski center|スキー場/i;

/** In the Alps a "ski club" is a downhill one: St. Moritz's Corviglia Ski Club sits at 2,480 m. */
const ALPINE = new Set(["ch", "at", "fr", "it", "de", "li"]);

/** How far around a town to list places. In the Alps, further is usually over a mountain, and the same few would repeat for every town. */
export const nearbyKm = (country: string | undefined) => (ALPINE.has(country ?? "") ? 15 : 40);

/** A name that is only the word for a cross-country centre gets its town, or "Langlaufzentrum" could be anywhere. */
export function nameWithTown(name: string, town: string | undefined): string {
  const bare = /^(langlaufzentrum|nordisches zentrum|nordic cent(re|er)|foyer (nordique|de ski de fond)|centro fondo|skistadion|skidstadion)$/i;
  return town && bare.test(name.trim()) ? `${name.trim()} ${town}` : name;
}

const LIFT = /(ski|schlepp|sessel)?lifte?\b|bergbahn|seilbahn|\w+bahnen\b|téléski|télésiège|snow ?park|wyciąg|sciovia|seggiovia|skihei[sz]/i;

/**
 * What the map's own tags, or a lift in the name, settle: "Nordic centre" or "Downhill". Null for most ski areas,
 * whose kind the map does not say (Seefeld's Rosshütte is one), so nothing is guessed.
 */
export function kindFromTags(name: string, tags: Record<string, string | undefined>): "Nordic centre" | "Downhill" | null {
  const piste = tags["piste:type"] ?? "";
  if (/nordic/.test(piste) || /cross_country_skiing/.test(tags.sport ?? "")) return "Nordic centre";
  return /downhill/.test(piste) || LIFT.test(name) ? "Downhill" : null;
}

/** What a place's name says it is: "Nordic centre", "Ski area", or null when it says nothing about skiing. */
export function kindFromName(name: string, country?: string): "Nordic centre" | "Ski area" | null {
  if (/schie(ß|ss)|shooting/i.test(name)) return null; // A biathlon range on its own.
  // A practice corner of a centre: one near Lenzerheide was listed for every town around it.
  if (/skills? ?park/i.test(name)) return null;
  if (/ski club/i.test(name) && !ALPINE.has(country ?? "")) return "Nordic centre";
  if (CROSS_COUNTRY.some((r) => r.test(name))) return "Nordic centre";
  if (SKI_AREA.test(name)) return "Ski area";
  // Not the spa, nor the walking.
  if (/nordic(?![ -](spa|walking))/i.test(name) && !nordicIsAPlace(country)) return "Nordic centre";
  return null;
}
