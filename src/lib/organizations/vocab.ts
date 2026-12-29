// Organizations (clubs, teams, shops, schools) and what a skier is in one.
// The keys are in the database's checks (20261268000000); the labels are what
// people read. Pure, so the form and its tests share one set of rules.

import { readWebsite } from "@/lib/labels/view";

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
  website: string | null;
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
  const site = readWebsite(form.get("website"));
  if ("error" in site) return { error: site.error };
  return {
    name,
    kind,
    city: text(form, "city", 80),
    contact_name: text(form, "contact_name", 80),
    contact_email,
    contact_phone: text(form, "contact_phone", 40),
    website: site.url,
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

/** Staff: people who wax for an organization but are not its skiers (20261271000000). */
export const STAFF_ROLES = ["wax_tech", "coach", "employee", "volunteer", "other"] as const;
export type StaffRole = (typeof STAFF_ROLES)[number];
export const STAFF_ROLE_LABELS: Record<StaffRole, string> = {
  wax_tech: "Wax tech",
  coach: "Coach",
  employee: "Employee",
  volunteer: "Volunteer",
  other: "Other",
};

export type StaffInput = { name: string; role: StaffRole; email: string | null; phone: string | null };

/** A staff member as typed: a name is needed, the rest is optional. */
export function readStaff(form: FormData): StaffInput | { error: string } {
  const name = String(form.get("name") ?? "")
    .trim()
    .replace(/\s+/g, " ");
  if (!name) return { error: "Enter a name." };
  if (name.length > 80) return { error: "Keep the name under 80 characters." };
  const r = String(form.get("role") ?? "");
  const role = (STAFF_ROLES as readonly string[]).includes(r) ? (r as StaffRole) : "wax_tech";
  const email = text(form, "email", 254);
  if (email && !looksLikeEmail(email)) return { error: "That email address does not look right." };
  return { name, role, email, phone: text(form, "phone", 40) };
}

/** Names offered for Waxed by: the organization's staff first, then names typed before, each once whatever its capitals. */
export function waxerNames(staff: string[], typedBefore: string[], limit = 40): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const n of [...staff, ...typedBefore]) {
    const k = n.trim().toLowerCase();
    if (!k || seen.has(k)) continue;
    seen.add(k);
    out.push(n.trim());
  }
  return out.slice(0, limit);
}
