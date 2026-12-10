"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import {
  GRID_FIELDS,
  isBlank,
  nameKey,
  readRole,
  readTechnique,
  readTick,
  rowProblems,
  shownName,
  uniqueName,
  type SkierRow,
} from "@/lib/skiers/rows";

export type RowResult = { key: string; ok: boolean; message?: string; duplicateOf?: string };
export type GridResult = { saved: number; results: RowResult[]; error?: string };

const MAX_ROWS = 300;

/**
 * Saves the grid's rows, one skier each, into the organization when one is
 * given. Never all-or-nothing: each row that can be saved is, and each that
 * cannot comes back with why, to stay in the grid ("X saved, Y need
 * attention"). Blank rows are skipped. A name already taken needs the row's
 * choice: use that skier (blanks filled, nothing overwritten) or add a new
 * one under a name nobody has.
 */
export async function saveSkierRows(organizationId: string | null, rows: SkierRow[]): Promise<GridResult> {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return { saved: 0, results: [], error: "You are signed out. Sign in again; the rows stay on this device." };
  if (!Array.isArray(rows) || rows.length > MAX_ROWS) return { saved: 0, results: [], error: `Save at most ${MAX_ROWS} rows at a time.` };

  if (organizationId) {
    const { data: org } = await supabase.from("organizations").select("id").eq("id", organizationId).maybeSingle();
    if (!org) return { saved: 0, results: [], error: "That organization is no longer on your account." };
  }
  const { data: current, error } = await supabase
    .from("skiers")
    .select("id, name, contact_email, contact_phone, usual_technique, notes, feedback_consent");
  if (error) return { saved: 0, results: [], error: `Could not read your skiers: ${error.message}` };
  type Existing = { id: string; name: string; contact_email: string | null; contact_phone: string | null; usual_technique: string | null; notes: string | null; feedback_consent: boolean };
  const byName = new Map(((current ?? []) as Existing[]).map((k) => [nameKey(k.name), k]));
  const taken = new Set(byName.keys());

  const results: RowResult[] = [];
  let saved = 0;
  for (const raw of rows) {
    // Only the known cells, each a short string: what the browser sends is not trusted.
    const r = { key: String(raw?.key ?? ""), existing: raw?.existing } as SkierRow;
    for (const f of GRID_FIELDS) r[f] = String(raw?.[f] ?? "").slice(0, 600);
    if (isBlank(r)) continue;
    const problems = Object.values(rowProblems(r));
    if (problems.length) {
      results.push({ key: r.key, ok: false, message: problems.join(" ") });
      continue;
    }
    const contact = {
      contact_email: r.email.trim() || null,
      contact_phone: r.phone.trim() || null,
      usual_technique: readTechnique(r.technique) ?? null,
    };
    const consent = readTick(r.consent) === true;
    const notes = r.notes.trim() || null;
    const name = shownName(r.first, r.last);
    const same = byName.get(nameKey(name));
    let skierId: string;
    if (same && r.existing !== "use" && r.existing !== "new") {
      results.push({ key: r.key, ok: false, duplicateOf: same.name, message: `You already have ${same.name}. Use that skier, or add a new one.` });
      continue;
    }
    if (same && r.existing === "use") {
      // Fill what is blank; never overwrite what is there. A tick is a choice, so it counts.
      const fill: Record<string, unknown> = {};
      if (!same.contact_email && contact.contact_email) fill.contact_email = contact.contact_email;
      if (!same.contact_phone && contact.contact_phone) fill.contact_phone = contact.contact_phone;
      if (!same.usual_technique && contact.usual_technique) fill.usual_technique = contact.usual_technique;
      if (!same.notes && notes) fill.notes = notes;
      if (consent && !same.feedback_consent) fill.feedback_consent = true;
      if (Object.keys(fill).length) {
        const { error: e } = await supabase.from("skiers").update(fill).eq("id", same.id);
        if (e) {
          results.push({ key: r.key, ok: false, message: `Could not update ${same.name}: ${e.message}` });
          continue;
        }
      }
      skierId = same.id;
    } else {
      const finalName = same ? uniqueName(r.first, r.last, taken) : name;
      const { data: made, error: e } = await supabase
        .from("skiers")
        .insert({
          user_id: auth.user.id,
          name: finalName,
          first_name: r.first.trim().replace(/\s+/g, " "),
          last_name: r.last.trim().replace(/\s+/g, " "),
          notes,
          feedback_consent: consent,
          ...contact,
        })
        .select("id, name, contact_email, contact_phone, usual_technique, notes, feedback_consent")
        .single();
      if (e || !made) {
        results.push({ key: r.key, ok: false, message: `Could not add: ${e?.message ?? "no row came back"}` });
        continue;
      }
      skierId = made.id as string;
      taken.add(nameKey(finalName));
      byName.set(nameKey(finalName), made as Existing);
    }
    if (organizationId) {
      const { error: e } = await supabase.from("skier_organizations").upsert(
        { skier_id: skierId, organization_id: organizationId, role: readRole(r.role) ?? null, group_label: r.group.trim() || null },
        { onConflict: "skier_id,organization_id" },
      );
      if (e) {
        results.push({ key: r.key, ok: false, message: `Saved the skier, but not into the organization: ${e.message}` });
        continue;
      }
    }
    saved++;
    results.push({ key: r.key, ok: true });
  }
  revalidatePath("/account", "layout");
  return { saved, results };
}
