/**
 * A skier as the owner asked to see them: a round photo with the name under
 * it, or a person's outline when there is no photo. Used wherever a skier is
 * named or picked (the picker, the screens' banner, Today, the Skis page).
 * `group` draws several people, for "Everyone".
 */
export function SkierAvatar({
  name,
  photo,
  size = "md",
  selected = false,
  group = false,
}: {
  name: string;
  /** A signed link to the skier's photo, or null for the outline. */
  photo?: string | null;
  size?: "sm" | "md";
  /** The skier picked now: a ring in the accent colour and the name in bold. */
  selected?: boolean;
  group?: boolean;
}) {
  // 25 % bigger than first built, at the owner's request: 50 and 70 px.
  const box = size === "sm" ? "size-12.5" : "size-17.5";
  const width = size === "sm" ? "w-20" : "w-24";
  return (
    <span className={`flex ${width} flex-col items-center gap-1`}>
      <span
        className={`flex ${box} shrink-0 items-center justify-center overflow-hidden rounded-full border-2 bg-tile text-muted ${selected ? "border-accent" : "border-line"}`}
      >
        {photo ? (
          // eslint-disable-next-line @next/next/no-img-element -- a signed, short-lived URL from a private bucket
          <img src={photo} alt="" className="size-full object-cover" />
        ) : group ? (
          <svg viewBox="0 0 24 24" aria-hidden className="size-2/3" fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round">
            <circle cx="9" cy="8" r="3.5" />
            <path d="M2.5 20c1.2-3.6 3.6-5.5 6.5-5.5s5.3 1.9 6.5 5.5" />
            <circle cx="17" cy="9" r="2.8" />
            <path d="M16 14.6c2.6.1 4.5 1.9 5.5 5.4" />
          </svg>
        ) : (
          <svg viewBox="0 0 24 24" aria-hidden className="size-2/3" fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round">
            <circle cx="12" cy="8" r="4" />
            <path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" />
          </svg>
        )}
      </span>
      <span className={`w-full truncate text-center text-xs ${selected ? "font-semibold text-ink" : ""}`}>{name}</span>
    </span>
  );
}
