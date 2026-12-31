import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { BackLink } from "@/components/nav-trail";
import { SubmitButton } from "@/components/submit-button";
import { ConfirmDelete } from "@/components/confirm-delete";
import { SkierAvatar } from "@/components/skier-avatar";
import { panel } from "@/components/fold";
import { createClient } from "@/lib/supabase/server";
import { supabaseUrl } from "@/lib/supabase/env";
import { logoUrl } from "@/lib/organizations/logo";
import { OrgLogo } from "@/components/org-logo";
import { loadSkierContext } from "@/lib/skiers/current";
import { loadMemberships, loadOrganization } from "@/lib/organizations/load";
import { ORG_KIND_LABELS, STAFF_ROLE_LABELS, describeMembership, groupLabels, inGroup, type OrgKind, type StaffRole } from "@/lib/organizations/vocab";
import { OrgForm } from "../org-form";
import { MemberFields } from "../member-fields";
import { StaffForm } from "../staff-form";
import { addMembers, addStaff, removeMember, removeStaff, setArchived, updateMember, updateOrganization, updateStaff } from "../actions";
import { PlanNote } from "@/components/plan-notice";
import { btn, btnSecondaryLink, pageMain } from "@/components/ui";
import { mayUseNumbers } from "@/lib/labels/allowed";
import { ShopJobs } from "@/components/organizations/shop-jobs";
import { readerTimeZone } from "@/lib/reader-zone";
import { dayIn } from "@/lib/venues/today";
import { loadShop } from "@/lib/shop/load";
import { sayFor } from "@/lib/shop/words";
import { AllCustomers } from "@/components/shop/all-customers";
import { loadChartPref } from "@/lib/chart/prefs-load";
import { loadCustomerSummaries } from "@/lib/shop/customers";
import { splitRecent } from "@/lib/shop/customers-chart";
import { LabelsPitch } from "@/components/shop/labels-pitch";
import { AddCustomerForm, CustomerIdForm } from "../customer-forms";
import { addCustomer, saveCustomerId } from "../customer-actions";

export const metadata: Metadata = { title: "Organization · My Wax Planner" };

export default function OrganizationPage({ params, searchParams }: PageProps<"/account/organizations/[id]">) {
  return (
    <main className={pageMain}>
      <BackLink fallback="/" className="-mb-3 inline-flex min-h-11 items-center self-start text-sm text-link underline" />
      <Suspense fallback={<p className="text-muted">Loading…</p>}>
        <Organization params={params} searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function Organization({
  params,
  searchParams,
}: {
  params: PageProps<"/account/organizations/[id]">["params"];
  searchParams: PageProps<"/account/organizations/[id]">["searchParams"];
}) {
  const [{ id }, q] = await Promise.all([params, searchParams]);
  const supabase = await createClient();
  const [shop, org, members, who, staff] = await Promise.all([
    loadShop(),
    loadOrganization(supabase, id),
    loadMemberships(supabase, id),
    loadSkierContext(),
    supabase.from("organization_staff").select("id, name, role, email, phone").eq("organization_id", id).order("name"),
  ]);
  if (staff.error) throw new Error(`Could not read the staff: ${staff.error.message}`);
  if (!org) notFound();
  // A shop account's own page is its Customers tab: customers for skiers, and none
  // of a team's roles, groups or trips (the owner's request, 29 December 2026).
  const isShop = shop !== null;
  const say = (text: string) => sayFor(isShop, text);
  // The shop's own numbers, where the account makes ski labels.
  const [labels, tz] = await Promise.all([mayUseNumbers(supabase, org.user_id), readerTimeZone()]);
  const logo = logoUrl(supabaseUrl(), org.logo_path);
  const here = `/account/organizations/${id}`;
  const groups = groupLabels(members);
  const group = typeof q.group === "string" && groups.some((g) => g.toLowerCase() === q.group?.toString().toLowerCase()) ? q.group : null;
  const skierById = new Map(who.skiers.map((k) => [k.id, k]));
  const shown = inGroup(members, group)
    .map((m) => ({ ...m, skier: skierById.get(m.skier_id) }))
    .filter((m) => m.skier)
    .sort((a, b) => a.skier!.name.localeCompare(b.skier!.name));
  // A shop lists only the last 24 hours' customers; the rest are in the folded chart (the owner's request, 30 December 2026).
  const everyone = isShop ? await loadCustomerSummaries(supabase, id) : [];
  const { recent } = splitRecent(everyone, new Date());
  const listed = isShop
    ? recent.map((c) => ({ skier_id: c.id, customer_id: c.customer_id, role: null, group_label: null, skier: { name: c.name, photo_url: skierById.get(c.id)?.photo_url ?? null }, note: c.lastActive === c.added_at ? "New" : null }))
    : shown.map((m) => ({ ...m, note: null }));
  const notIn = who.skiers.filter((k) => !members.some((m) => m.skier_id === k.id));
  const added = Number(q.added);

  // A shop's are a box of their own at the foot of Customers, clear of the list (the owner's note, 31 December 2026).
  const spreadsheets = (
    <>
      <li>
        <Link href={`${here}/add`} className="flex min-h-14 flex-col justify-center px-4 py-2 active:bg-tile">
          <span className="font-semibold text-link">{say("+ Add new skiers as a spreadsheet")}</span>
          <span className="text-sm text-muted">Type them in, or paste rows from Excel, Numbers or Google Sheets</span>
        </Link>
      </li>
      {members.length > 0 && (
        <li>
          <Link href={`${here}/skis`} className="flex min-h-14 flex-col justify-center px-4 py-2 active:bg-tile">
            <span className="font-semibold text-link">+ Add skis as a spreadsheet</span>
            <span className="text-sm text-muted">{isShop ? "A row per pair, for any of your customers" : "A row per pair, for the skiers above"}</span>
          </Link>
        </li>
      )}
    </>
  );

  return (
    <>
      {/* A shop's logo is its banner: wide ones are common, and unreadable in a small square. */}
      <div className={isShop ? "flex flex-col items-start gap-3" : "flex items-center gap-3"}>
        {logo && (
          // eslint-disable-next-line @next/next/no-img-element -- a public logo the account uploaded
          <img src={logo} alt="" className={isShop ? "max-h-24 max-w-[min(100%,18rem)] rounded-lg border border-line bg-white object-contain p-2" : "size-14 shrink-0 rounded-lg border border-line bg-white object-contain p-1"} />
        )}
        <div className="min-w-0">
        <h1 className="text-2xl font-bold">{org.name}</h1>
        <p className="text-muted">
          {[ORG_KIND_LABELS[org.kind as OrgKind] ?? "Other", org.city, org.archived_at ? "Archived" : null].filter(Boolean).join(" · ")}
        </p>
        </div>
      </div>

      {/* Under the name: as "Details" at the foot of the page it was not found (the owner, 22 December 2026). */}
      <details className="rounded-2xl border border-line bg-surface" open={q.edit === "1"}>
        <summary className="flex min-h-14 cursor-pointer items-center px-4 font-semibold text-link active:bg-tile">{isShop ? "Edit this shop" : "Edit this organization"}</summary>
        <div className="px-4 pb-4">
          {(org.contact_name || org.contact_email || org.contact_phone) && (
            <p className="mb-3 text-sm text-muted">{[org.contact_name, org.contact_email, org.contact_phone].filter(Boolean).join(" · ")}</p>
          )}
          <OrgForm save={updateOrganization.bind(null, id)} initial={org} submitLabel="Save" />
          <div className="mt-4 border-t border-line pt-4">
            <OrgLogo organizationId={id} userId={org.user_id} url={logo} />
          </div>
          {/* Shops only, and once there is a logo for it to stand beside. */}
          {isShop && (logo || org.icon_path) && (
            <div className="mt-4 border-t border-line pt-4">
              <OrgLogo organizationId={id} userId={org.user_id} url={logoUrl(supabaseUrl(), org.icon_path)} which="icon" />
            </div>
          )}
        </div>
      </details>

      {q.saved === "new" && (
        <p role="status" className="rounded-lg border border-accent bg-tile p-3 text-sm">
          {isShop ? (
            <>
              <strong>Shop added.</strong> Next, open Edit this shop to add your logo, then add your customers below.
            </>
          ) : (
            <>
              <strong>Organization added.</strong> Now add its skiers under Skiers.
            </>
          )}
        </p>
      )}
      {Number.isInteger(added) && added > 0 && (
        <p role="status" className="rounded-lg border border-accent bg-tile p-3 text-sm">
          Added {added} {say(added === 1 ? "skier" : "skiers")}.
        </p>
      )}
      {q.added === "0" && (
        <p role="alert" className="rounded-lg border border-line bg-surface p-3 text-sm text-danger">
          Nobody was ticked, so nobody was added.
        </p>
      )}

      {/* A shop account has these on History: here they read as the start of a new wax job (the owner, 29 December 2026). */}
      {labels && !isShop && (
        <ShopJobs
          supabase={supabase}
          organizationId={id}
          members={members}
          names={new Map(who.skiers.map((k) => [k.id, k.name]))}
          me={who.me}
          find={typeof q.find === "string" ? q.find.trim().slice(0, 60) : ""}
          today={dayIn(new Date(), tz)}
          timeZone={tz}
        />
      )}

      <section aria-labelledby="members" className="flex flex-col gap-2">
        <div className="flex items-baseline justify-between gap-3">
          <h2 id="members" className="text-xl font-semibold">
            {say("Skiers")}
          </h2>
          <span className="text-sm text-muted">
            {members.length} {say(members.length === 1 ? "skier" : "skiers")}
          </span>
        </div>
        {!isShop && groups.length > 0 && (
          <nav aria-label="Group" className="flex flex-wrap gap-2">
            {[null, ...groups].map((g) => {
              const on = (group ?? null)?.toLowerCase() === g?.toLowerCase() || (!group && !g);
              return (
                <Link
                  key={g ?? "all"}
                  href={g ? `${here}?group=${encodeURIComponent(g)}` : here}
                  aria-current={on ? "true" : undefined}
                  className={`inline-flex min-h-11 items-center rounded-lg border px-4 text-sm font-semibold ${on ? "border-accent bg-accent text-on-accent" : "border-line bg-surface active:bg-tile"}`}
                >
                  {g ?? "All groups"}
                </Link>
              );
            })}
          </nav>
        )}
        <ul className={panel}>
          {isShop && (
            <li>
              <details open={q.saved === "new"} className="group">
                <summary className="flex min-h-14 cursor-pointer list-none items-center px-4 font-semibold text-link before:hidden active:bg-tile">
                  + Add a customer
                </summary>
                <div className="flex flex-col gap-4 px-4 pb-4">
                  <PlanNote kind="skiers" />
                  <AddCustomerForm save={addCustomer.bind(null, id)} />
                </div>
              </details>
            </li>
          )}
          {isShop && members.length > 0 && <li className="px-4 py-2 text-sm text-muted">New customers created in the last 24 hours</li>}
          {listed.map((m) => (
            <li key={m.skier_id}>
              <details className="group">
                {/* A shop's rows are an eighth shorter: the owner's note, 31 December 2026. */}
                <summary className={`flex min-h-14 cursor-pointer list-none items-center gap-3 px-4 before:hidden active:bg-tile ${isShop ? "py-1" : "py-2"}`}>
                  <SkierAvatar name="" photo={m.skier!.photo_url ?? null} size="sm" />
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="truncate font-semibold">{m.skier!.name}</span>
                    <span className="truncate text-sm text-muted">{isShop
                        ? [m.customer_id ? `Customer ID ${m.customer_id}` : "No Customer ID", m.note].filter(Boolean).join(" · ")
                        : [describeMembership(m), m.customer_id && `Customer ${m.customer_id}`].filter(Boolean).join(" · ") || "No role or group"}</span>
                  </span>
                  <span className="text-sm font-semibold text-link group-open:hidden">Edit</span>
                </summary>
                <div className="flex flex-col gap-3 px-4 pb-4">
                  {isShop ? (
                    <CustomerIdForm save={saveCustomerId.bind(null, id, m.skier_id)} value={m.customer_id} />
                  ) : (
                  <form action={updateMember.bind(null, id, m.skier_id)} noValidate className="flex flex-col gap-2">
                    <input type="hidden" name="back" value={group ? `${here}?group=${encodeURIComponent(group)}` : here} />
                    <MemberFields role={m.role} group={m.group_label} groups={groups} listId={`groups-${m.skier_id}`} customer={labels || m.customer_id ? m.customer_id : undefined} />
                    <SubmitButton pendingLabel="Saving…" className={btn}>
                      Save
                    </SubmitButton>
                  </form>
                  )}
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Link href={`/account/skiers/${m.skier_id}`} className="inline-flex min-h-11 items-center text-sm text-link underline">
                      {m.skier!.name}&apos;s page
                    </Link>
                    {isShop && (
                      <Link href={`/wax-box/skis?skier=${m.skier_id}`} className="inline-flex min-h-11 items-center text-sm text-link underline">
                        Skis
                      </Link>
                    )}
                    {/* A shop removes a customer on their page: out of the shop only, they would be on no list at all. */}
                    {!isShop && <RemoveButton action={removeMember.bind(null, id, m.skier_id, "organization")} name={m.skier!.name} />}
                  </div>
                </div>
              </details>
            </li>
          ))}
          {listed.length === 0 && (
            <li className="px-4 py-3 text-sm text-muted">{group ? `Nobody in ${group}.` : isShop && members.length > 0 ? "Nobody yet. All customers are below." : say("No skiers yet.")}</li>
          )}
          {!isShop && spreadsheets}
          {/* A shop's customers are all in it, unless some were added before it was a shop. */}
          {(!isShop || notIn.length > 0) && (
          <li>
            <details open={!isShop && members.length === 0 && notIn.length > 0} className="group">
              <summary className="flex min-h-14 cursor-pointer list-none items-center px-4 font-semibold text-link before:hidden active:bg-tile">
                {say("+ Add skiers already on your account")}
              </summary>
              <div className="px-4 pb-4">
                {notIn.length === 0 ? (
                  <p className="text-sm text-muted">
                    Every skier on your account is in it already. New skiers are added on{" "}
                    <Link href="/account#skiers" className="text-link underline">
                      Account
                    </Link>
                    .
                  </p>
                ) : (
                  <form action={addMembers.bind(null, id)} noValidate className="flex flex-col gap-3">
                    <fieldset>
                      <legend className="mb-2 text-sm font-semibold">Tick everyone to add</legend>
                      <div className="flex flex-col gap-2">
                        {notIn.map((k) => (
                          <label
                            key={k.id}
                            className="flex min-h-11 items-center gap-3 rounded-lg border border-line px-3 has-[:checked]:border-accent has-[:checked]:bg-tile"
                          >
                            <input type="checkbox" name="skier" value={k.id} className="size-5" />
                            <SkierAvatar name="" photo={k.photo_url ?? null} size="sm" />
                            <span className="truncate">{k.name}</span>
                          </label>
                        ))}
                      </div>
                    </fieldset>
                    {!isShop && <MemberFields groups={groups} listId="groups-add" group={group} />}
                    <SubmitButton pendingLabel="Adding…" className={btn}>
                      {say("Add the ticked skiers")}
                    </SubmitButton>
                  </form>
                )}
              </div>
            </details>
          </li>
          )}
        </ul>
        {everyone.length > 0 && <AllCustomers all={everyone} timeZone={tz} accountPref={await loadChartPref("wax.customersChart")} />}
        <div className="flex flex-wrap gap-2">
          <Link
            // A shop's History has no Organization filter: it has only itself.
            href={isShop ? "/history?period=all" : `/history?org=${id}&period=all`}
            className={btnSecondaryLink}
          >
            Waxing history
          </Link>
          {!isShop && (
            <Link href={`/trips?org=${id}`} className={btnSecondaryLink}>
              Trips and races
            </Link>
          )}
        </div>
        {isShop && <ul className={panel}>{spreadsheets}</ul>}
      </section>

      {shop && !shop.labels && <LabelsPitch />}

      {/* People who wax for it but are not its skiers (the owner's request): kept out of every skier list. */}
      <section aria-labelledby="staff" className="flex flex-col gap-2">
        <div className="flex items-baseline justify-between gap-3">
          <h2 id="staff" className="text-xl font-semibold">
            Staff
          </h2>
          <span className="text-sm text-muted">{isShop ? "The people who wax here" : "Wax techs, coaches and others who wax but do not ski here"}</span>
        </div>
        <ul className={panel}>
          {(staff.data ?? []).map((p) => (
            <li key={p.id as string}>
              <details className="group">
                <summary className="flex min-h-14 cursor-pointer list-none items-center gap-3 px-4 py-2 before:hidden active:bg-tile">
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="truncate font-semibold">{p.name as string}</span>
                    <span className="truncate text-sm text-muted">
                      {[STAFF_ROLE_LABELS[p.role as StaffRole] ?? "Other", p.email, p.phone].filter(Boolean).join(" · ")}
                    </span>
                  </span>
                  <span className="text-sm font-semibold text-link group-open:hidden">Edit</span>
                </summary>
                <div className="flex flex-col gap-3 px-4 pb-4">
                  <StaffForm
                    save={updateStaff.bind(null, id, p.id as string)}
                    initial={{ name: p.name as string, role: p.role as string, email: p.email as string | null, phone: p.phone as string | null }}
                    submitLabel="Save"
                  />
                  <div className="flex justify-end">
                    <ConfirmDelete action={removeStaff.bind(null, id, p.id as string)} label={`${p.name as string} from the staff list`} verb="Remove" />
                  </div>
                </div>
              </details>
            </li>
          ))}
          {(staff.data ?? []).length === 0 && <li className="px-4 py-3 text-sm text-muted">No staff yet.</li>}
          <li>
            <details className="group">
              <summary className="flex min-h-14 cursor-pointer list-none items-center px-4 font-semibold text-link before:hidden active:bg-tile">
                + Add staff
              </summary>
              <div className="px-4 pb-4">
                <StaffForm save={addStaff.bind(null, id)} submitLabel="Add to staff" />
                {!isShop && (
                  <p className="mt-2 text-sm text-muted">Their names are suggested under Waxed by when you record wax jobs for this organization&apos;s trips.</p>
                )}
              </div>
            </details>
          </li>
        </ul>
      </section>

      {/* A shop account has nothing without its shop, so only Restore is offered. */}
      {(!isShop || org.archived_at) && (
      <form action={setArchived.bind(null, id, !org.archived_at)} className="flex flex-col gap-1">
        <SubmitButton
          pendingLabel={org.archived_at ? "Restoring…" : "Archiving…"}
          className="min-h-11 rounded-xl border border-line bg-surface px-4 font-semibold active:bg-tile disabled:opacity-60"
        >
          {org.archived_at ? "Restore from the archive" : "Archive this organization"}
        </SubmitButton>
        <p className="text-sm text-muted">
          {org.archived_at
            ? "It goes back into your lists and filters."
            : "It leaves your lists and filters. Its skiers, trips and wax jobs are kept, and you can restore it. Once archived, it can be deleted."}
        </p>
      </form>
      )}
      {/* Archived ones only: the next screen says what goes and what stays. */}
      {org.archived_at && (
        <Link
          href={`${here}/delete`}
          className="flex min-h-11 items-center justify-center rounded-xl border border-line bg-surface px-4 font-semibold text-danger active:bg-tile"
        >
          Delete this organization…
        </Link>
      )}
    </>
  );
}

/** Remove from the organization (the skier stays on the account): two taps, as Delete does. */
function RemoveButton({ action, name }: { action: () => Promise<void>; name: string }) {
  return <ConfirmDelete action={action} label={`${name} from this organization`} verb="Remove" />;
}
