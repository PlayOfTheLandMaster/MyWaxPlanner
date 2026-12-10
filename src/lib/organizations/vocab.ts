// Organizations (clubs, teams, shops, schools) and what a skier is in one.
// The keys are in the database's checks (20261268000000); the labels are what
// people read. Pure, so the form and its tests share one set of rules.

export const ORG_KINDS = ["club", "team", "shop", "school", "other"] as const;
export type OrgKind = (typeof ORG_KINDS)[number];
export const ORG_KIND_LABELS: Record<OrgKind, string> = {
  club: "Club",
  team: "Team",
  shop: "Shop",
  school: "School",
  other: "Other",
};

export const MEMBER_ROLES = ["athlete", "coach", "parent", "other"] as const;
export type MemberRole = (typeof MEMBER_ROLES)[number];
export const MEMBER_ROLE_LABELS: Record<MemberRole, string> = {
  athlete: "Athlete",
  coach: "Coach",
  parent: "Parent contact",
  other: "Other",
};

export type OrganizationInput = {
  name: string;
  kind: OrgKind;
  city: string | null;
  contact_name: string | null;
  contact_email: string | null;
  contact_phone: string | null;
  notes: string | null;
};

const text = (form: FormData, key: string, max: number) => {
  const v = String(form.get(key) ?? "").trim();
  return v ? v.slice(0, max) : null;
};

/** A plain check, not a full one: something@something.something, no spaces. */
export const looksLikeEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);

/** What a save may contain: every action runs it, because a form is not a check. */
export function readOrganization(form: FormData): OrganizationInput | { error: string } {
  const name = text(form, "name", 80);
  if (!name) return { error: "Give the organization a name." };
  const kindRaw = String(form.get("kind") ?? "club");
  const kind = (ORG_KINDS as readonly string[]).includes(kindRaw) ? (kindRaw as OrgKind) : "club";
  const contact_email = text(form, "contact_email", 254);
  if (contact_email && !looksLikeEmail(contact_email)) return { error: `“${contact_email}” does not look like an email address.` };
  return {
    name,
    kind,
    city: text(form, "city", 80),
    contact_name: text(form, "contact_name", 80),
    contact_email,
    contact_phone: text(form, "contact_phone", 40),
    notes: text(form, "notes", 1000),
  };
}

/** A membership's role and group label, both optional. */
export function readMembership(form: FormData): { role: MemberRole | null; group_label: string | null } {
  const r = String(form.get("role") ?? "");
  const role = (MEMBER_ROLES as readonly string[]).includes(r) ? (r as MemberRole) : null;
  return { role, group_label: text(form, "group_label", 40) };
}

/** "Athlete · U16", or "" when neither is set. */
export function describeMembership(m: { role: string | null; group_label: string | null }): string {
  const role = m.role && (MEMBER_ROLES as readonly string[]).includes(m.role) ? MEMBER_ROLE_LABELS[m.role as MemberRole] : null;
  return [role, m.group_label].filter(Boolean).join(" · ");
}

/** The group labels used in one organization, A–Z, each once ("U16" and "u16" are one). */
export function groupLabels(members: { group_label: string | null }[]): string[] {
  const seen = new Map<string, string>();
  for (const m of members) {
    const g = m.group_label?.trim();
    if (g && !seen.has(g.toLowerCase())) seen.set(g.toLowerCase(), g);
  }
  return [...seen.values()].sort((a, b) => a.localeCompare(b));
}

/** The members in a group, matched as groupLabels matches; no group means everyone. */
export function inGroup<T extends { group_label: string | null }>(members: T[], group: string | null): T[] {
  if (!group) return members;
  const g = group.trim().toLowerCase();
  return members.filter((m) => m.group_label?.trim().toLowerCase() === g);
}
