import { test } from "node:test";
import assert from "node:assert/strict";
import { STAFF_ROLES, STAFF_ROLE_LABELS, describeMembership, groupLabels, inGroup, readMembership, readOrganization, readStaff, waxerNames } from "./vocab";

const form = (o: Record<string, string>) => {
  const f = new FormData();
  for (const [k, v] of Object.entries(o)) f.set(k, v);
  return f;
};

test("an organization needs a name, and blanks become null", () => {
  assert.deepEqual(readOrganization(form({ name: "  " })), { error: "Give the organization a name." });
  assert.deepEqual(readOrganization(form({ name: " Rossland Nordic ", kind: "club", city: "" })), {
    name: "Rossland Nordic",
    kind: "club",
    city: null,
    contact_name: null,
    contact_email: null,
    contact_phone: null,
    website: null,
    notes: null,
  });
});

test("an unknown kind falls back to club, and a bad email is refused", () => {
  const r = readOrganization(form({ name: "A", kind: "gang" }));
  assert.ok(!("error" in r) && r.kind === "club");
  assert.ok("error" in readOrganization(form({ name: "A", contact_email: "coach at club" })));
  const ok = readOrganization(form({ name: "A", contact_email: "coach@club.ca" }));
  assert.ok(!("error" in ok) && ok.contact_email === "coach@club.ca");
});

test("a membership keeps only known roles", () => {
  assert.deepEqual(readMembership(form({ role: "coach", group_label: " U16 " })), { role: "coach", group_label: "U16" });
  assert.deepEqual(readMembership(form({ role: "boss" })), { role: null, group_label: null });
  assert.equal(describeMembership({ role: "parent", group_label: "Masters" }), "Parent contact · Masters");
  assert.equal(describeMembership({ role: null, group_label: null }), "");
});

test("group labels are listed once whatever their capitals, and a group picks its members", () => {
  const members = [
    { id: 1, group_label: "U16" },
    { id: 2, group_label: "u16" },
    { id: 3, group_label: "Masters" },
    { id: 4, group_label: null },
  ];
  assert.deepEqual(groupLabels(members), ["Masters", "U16"]);
  assert.deepEqual(
    inGroup(members, "U16").map((m) => m.id),
    [1, 2],
  );
  assert.equal(inGroup(members, null).length, 4);
});

test("staff: a name is needed, the role defaults to wax tech, a bad email is refused", () => {
  const f = (o: Record<string, string>) => {
    const d = new FormData();
    for (const [k, v] of Object.entries(o)) d.set(k, v);
    return d;
  };
  assert.deepEqual(readStaff(f({ name: "  Kari   N " })), { name: "Kari N", role: "wax_tech", email: null, phone: null });
  assert.deepEqual(readStaff(f({ name: "Ola", role: "coach", email: "ola@club.no", phone: "123" })), { name: "Ola", role: "coach", email: "ola@club.no", phone: "123" });
  assert.equal((readStaff(f({ name: "Ola", role: "boss" })) as { role: string }).role, "wax_tech");
  assert.deepEqual(readStaff(f({ name: "" })), { error: "Enter a name." });
  assert.deepEqual(readStaff(f({ name: "Ola", email: "nope" })), { error: "That email address does not look right." });
});

test("Waxed by suggestions: staff first, then earlier names, each once", () => {
  assert.deepEqual(waxerNames(["Kari", "Ola"], ["kari", "Finn", "", "Ola "]), ["Kari", "Ola", "Finn"]);
});

test("every staff role has a label", () => {
  for (const r of STAFF_ROLES) assert.ok(STAFF_ROLE_LABELS[r]);
});
