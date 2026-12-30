import { loadSkierContext } from "@/lib/skiers/current";
import { loadShop } from "@/lib/shop/load";
import { FALLBACK } from "@/lib/profile/name";
import { SkierPicker } from "./skier-picker";
import { SkierAvatar } from "./skier-avatar";

/**
 * Whose skis, at the top of screens where it matters: their photo (or an
 * outline) with the name under it, then Change. Shown
 * only once the account has skiers. `override` names someone else when the
 * screen is showing them for the moment (a History filter, a Skis chip);
 * `everyone` when it shows all skiers.
 */
export async function SkierBanner({
  override,
  everyone,
  returnTo,
}: {
  override?: string | null;
  everyone?: boolean;
  /** Where to land after picking, when this page's address names a skier of its own. */
  returnTo?: string;
}) {
  const [shop, { skiers, current, key, me, mePhoto }] = await Promise.all([loadShop(), loadSkierContext()]);
  // A shop picks nobody to wax for: its screens show every customer, and a job starts from the Customer ID.
  if (shop || skiers.length === 0) return null;
  const picked = current?.name ?? me;
  const name = everyone ? "Everyone" : (override ?? picked);
  // The photo of whoever the screen is showing: an override is named, so find them by name.
  const shown = everyone ? null : override ? skiers.find((k) => k.name === override) : current;
  const photo = everyone ? null : shown ? (shown.photo_url ?? null) : override && override !== me ? null : mePhoto;
  return (
    // Keyed on the picked skier, so the picker folds shut again once a pick lands.
    <details key={key} className="group">
      <summary className="flex min-h-11 cursor-pointer list-none flex-wrap items-center gap-x-2 text-sm [&::-webkit-details-marker]:hidden">
        {/* Whose skis: their photo (or an outline) with the name under it. */}
        <span className="shrink-0 whitespace-nowrap text-muted">{everyone || override ? "Showing" : "Waxing for"}</span>
        <SkierAvatar name={name === FALLBACK ? "My skis" : name} photo={photo} size="sm" named group={everyone} />
        {name !== picked && <span className="text-muted">(you&apos;re waxing for {current ? picked : "yourself"})</span>}
        <span className="text-link underline group-open:hidden">Change</span>
        <span className="hidden text-link underline group-open:inline">Close</span>
      </summary>
      <div className="flex flex-col gap-2 pt-2">
        <p className="text-sm text-muted">Waxing for</p>
        <SkierPicker skiers={skiers} current={key} me={me} mePhoto={mePhoto} returnTo={returnTo} />
      </div>
    </details>
  );
}
