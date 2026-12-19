// Who the account waxes for, asked on the welcome screen (the UX plan's
// layout 5). Null means not asked yet, which shows everything, as before the
// question existed; only "own" hides the team parts of the app.

export const WAXES_FOR = ["own", "team"] as const;
export type WaxesFor = (typeof WAXES_FOR)[number];

export const WAXES_FOR_LABELS: Record<WaxesFor, { title: string; detail: string }> = {
  own: { title: "My own skis", detail: "Your skis, and a family member's if you like." },
  team: { title: "A team, club or shop", detail: "Skiers, organizations, trips and races." },
};

/** The stored value, or null when it was never asked. */
export function readWaxesFor(v: unknown): WaxesFor | null {
  return typeof v === "string" && (WAXES_FOR as readonly string[]).includes(v) ? (v as WaxesFor) : null;
}

/** Whether the Team tab, organizations and trips are shown: everyone but "my own skis". */
export const showsTeam = (w: WaxesFor | null) => w !== "own";
