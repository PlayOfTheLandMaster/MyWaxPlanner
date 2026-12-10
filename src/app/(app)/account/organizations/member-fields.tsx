import { MEMBER_ROLES, MEMBER_ROLE_LABELS } from "@/lib/organizations/vocab";

const field = "min-h-11 w-full rounded-lg border border-line bg-surface px-3 text-base";
const label = "flex flex-col gap-1 text-sm font-medium";

/** Role and group label, both optional; shared by adding members, joining from a skier's page and editing a member. */
export function MemberFields({ role, group, groups, listId }: { role?: string | null; group?: string | null; groups: string[]; listId: string }) {
  return (
    <div className="grid grid-cols-2 gap-2">
      <label className={label}>
        Role
        <select name="role" defaultValue={role ?? ""} className={field}>
          <option value="">Not set</option>
          {MEMBER_ROLES.map((r) => (
            <option key={r} value={r}>
              {MEMBER_ROLE_LABELS[r]}
            </option>
          ))}
        </select>
      </label>
      <label className={label}>
        Group
        {/* The groups already used, offered as they type, so "U16" stays one group. */}
        <input name="group_label" maxLength={40} defaultValue={group ?? ""} list={listId} className={field} autoComplete="off" />
        <datalist id={listId}>
          {groups.map((g) => (
            <option key={g} value={g} />
          ))}
        </datalist>
      </label>
      <p className="col-span-2 text-sm text-muted">Both optional. A group is a label such as U16 or Masters.</p>
    </div>
  );
}
