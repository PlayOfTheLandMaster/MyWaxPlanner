import { Suspense } from "react";
import Link from "next/link";
import { SubmitButton } from "@/components/submit-button";
import { BackLink } from "@/components/nav-trail";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { SkierForm } from "../../skier-form";
import { readerTimeZone } from "@/lib/reader-zone";
import { birthYears, describeBody } from "@/lib/skiers/body";
import { deleteSkier, updateSkier } from "../../skier-actions";
import { SkierPhoto } from "@/components/skier-photo";
import { skierPhotoUrls } from "@/lib/skiers/load";
import { currentUser } from "@/lib/auth/current-user";
import { panel } from "@/components/fold";
import { ConfirmDelete } from "@/components/confirm-delete";
import { loadMemberships, loadOrganizations } from "@/lib/organizations/load";
import { loadWaxesFor } from "@/lib/profile/waxes-for-load";
import { showsTeam } from "@/lib/profile/waxes-for";
import { describeMembership, groupLabels } from "@/lib/organizations/vocab";
import { CustomerForm } from "../../organizations/customer-forms";
import { updateCustomer } from "../../organizations/customer-actions";
import { MemberFields } from "../../organizations/member-fields";
import { joinOrganization, removeMember, updateMember } from "../../organizations/actions";
import { fullName } from "@/lib/labels/shop-jobs";
import { splitName } from "@/lib/profile/name";
import { btn, pageMain, textBox } from "@/components/ui";
import { customersHref, loadShop } from "@/lib/shop/load";

export const metadata: Metadata = { title: "Skier · My Wax Planner" };

export default function SkierPage({ params }: PageProps<"/account/skiers/[id]">) {
  return (
    <main className={pageMain}>
      <BackLink fallback="/account" className="inline-flex min-h-11 items-center self-start text-sm text-link underline" />
      <Suspense fallback={<p className="text-muted">Loading…</p>}>
        <Skier params={params} />
      </Suspense>
    </main>
  );
}

async function Skier({ params }: { params: PageProps<"/account/skiers/[id]">["params"] }) {
  const { id } = await params;
  const supabase = await createClient();
  const [{ data: skier, error }, skis, user, orgs, memberships, waxesFor, shop] = await Promise.all([
    supabase.from("skiers").select("id, name, notes, photo_path, birth_year, birth_month, weight_kg, first_name, last_name, contact_email, contact_phone, usual_technique, feedback_consent, feedback_consent_at").eq("id", id).maybeSingle(),
    supabase.from("skis").select("id, name").eq("skier_id", id).order("name"),
    currentUser(),
    loadOrganizations(supabase),
    loadMemberships(supabase),
    loadWaxesFor(),
    loadShop(),
  ]);
  if (error && error.code !== "22P02") throw new Error(`Could not read the skier: ${error.message}`);
  if (!skier || !user) notFound();
  const zone = await readerTimeZone();
  const member = memberships.find((m) => m.skier_id === id && m.organization_id === shop?.org?.id);
  const consentDate = skier.feedback_consent_at
    ? new Date(skier.feedback_consent_at).toLocaleDateString("en-CA", { timeZone: zone, year: "numeric", month: "short", day: "numeric" })
    : null;
  const photo = skier.photo_path ? ((await skierPhotoUrls(supabase, [skier.photo_path])).get(skier.photo_path) ?? null) : null;

  // A shop's customer: only what a shop keeps, in one form with one Save, by whole name.
  const customer = shop?.org && member ? { shopId: shop.org.id, customer_id: member.customer_id } : null;
  const name = shop ? fullName(skier, skier.name) : skier.name;
  const parts = splitName(skier.name);

  return (
    <>
      <div>
        <h1 className="text-2xl font-bold">{name}</h1>
        {!shop && describeBody(skier) && <p className="text-muted">{describeBody(skier)}</p>}
      </div>
      {customer && (
        <section className="rounded-xl border border-line bg-surface p-4" aria-label="Details">
          <CustomerForm
            save={updateCustomer.bind(null, customer.shopId, id)}
            backTo={`/account/organizations/${customer.shopId}`}
            initial={{ ...skier, first_name: skier.first_name || parts.first_name, last_name: skier.last_name || parts.last_initial, customer_id: customer.customer_id }}
          />
        </section>
      )}
      <section className="flex flex-col gap-2 rounded-xl border border-line bg-surface p-4" aria-labelledby="skier-photo">
        <h2 id="skier-photo" className="font-semibold">
          Photo
        </h2>
        <SkierPhoto who={id} userId={user.id} name={name} url={photo} />
      </section>
      {!customer && <section className="rounded-xl border border-line bg-surface p-4">
        <SkierForm save={updateSkier.bind(null, id)} initial={{ ...skier, consentDate }} submitLabel="Save" years={birthYears()} backTo={shop ? customersHref(shop) : "/account"} />
      </section>}
      <section className="flex flex-col gap-2 rounded-xl border border-line bg-surface p-4">
        <h2 className="font-semibold">Skis</h2>
        {(skis.data ?? []).length === 0 ? (
          <p className="text-sm text-muted">No skis yet.</p>
        ) : (
          <ul className="flex flex-col">
            {(skis.data ?? []).map((k) => (
              <li key={k.id}>
                <Link href={`/wax-box/skis/${k.id}`} className="flex min-h-11 items-center text-link underline">
                  {k.name}
                </Link>
              </li>
            ))}
          </ul>
        )}
        <Link
          href={`/wax-box/skis/new?skier=${id}`}
          className="flex min-h-11 items-center justify-center rounded-lg border border-line px-4 font-semibold active:bg-tile"
        >
          {shop ? "Add a pair of skis" : "Add skis"} for {name}
        </Link>
        <Link href={`/history?skier=${id}&period=all`} className="self-start text-sm text-link underline">
          {name}&apos;s {shop ? "wax jobs" : "waxing history"}
        </Link>
      </section>
      {/* Left out for a shop, whose customers are all its own, and for "My own skis" (the welcome screen), unless organizations were made before. */}
      {!shop && (showsTeam(waxesFor) || orgs.length > 0) && <Organizations skierId={id} name={skier.name} orgs={orgs} memberships={memberships} />}
      <details className="rounded-lg border border-line">
        <summary className="flex min-h-11 cursor-pointer items-center px-4 text-danger">Remove {name}</summary>
        <form action={deleteSkier.bind(null, id)} className="flex flex-col gap-2 p-3 pt-0">
          <p className="text-sm text-muted">{shop ? "Their skis and wax jobs are kept, with no customer named." : "Their skis and waxing history are kept, listed as yours."}</p>
          <SubmitButton pendingLabel="Removing…" className="min-h-11 rounded-lg bg-danger px-4 font-semibold text-on-accent active:opacity-70 disabled:opacity-60">
            Yes, remove
          </SubmitButton>
        </form>
      </details>
    </>
  );
}

/** The clubs, teams and shops this skier is in: a row each, to change the role and group, and a way to add one more. */
function Organizations({
  skierId,
  name,
  orgs,
  memberships,
}: {
  skierId: string;
  name: string;
  orgs: Awaited<ReturnType<typeof loadOrganizations>>;
  memberships: Awaited<ReturnType<typeof loadMemberships>>;
}) {
  const here = `/account/skiers/${skierId}`;
  const mine = memberships
    .filter((m) => m.skier_id === skierId)
    .map((m) => ({ ...m, org: orgs.find((o) => o.id === m.organization_id) }))
    .filter((m) => m.org)
    .sort((a, b) => a.org!.name.localeCompare(b.org!.name));
  const open = orgs.filter((o) => !o.archived_at && !mine.some((m) => m.organization_id === o.id));
  const groups = groupLabels(memberships);
  return (
    <section aria-labelledby="organizations" className="flex flex-col gap-2">
      <h2 id="organizations" className="scroll-mt-4 text-xl font-semibold">
        Organizations
      </h2>
      <ul className={panel}>
        {mine.map((m) => (
          <li key={m.organization_id}>
            <details className="group">
              <summary className="flex min-h-14 cursor-pointer list-none items-center gap-3 px-4 py-2 before:hidden active:bg-tile">
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="truncate font-semibold">{m.org!.name}</span>
                  <span className="truncate text-sm text-muted">
                    {[describeMembership(m) || "No role or group", m.org!.archived_at ? "Archived" : null].filter(Boolean).join(" · ")}
                  </span>
                </span>
                <span className="text-sm font-semibold text-link group-open:hidden">Edit</span>
              </summary>
              <div className="flex flex-col gap-3 px-4 pb-4">
                <form action={updateMember.bind(null, m.organization_id, skierId)} noValidate className="flex flex-col gap-2">
                  <input type="hidden" name="back" value={here} />
                  <MemberFields role={m.role} group={m.group_label} groups={groups} listId={`groups-${m.organization_id}`} />
                  <SubmitButton pendingLabel="Saving…" className={btn}>
                    Save
                  </SubmitButton>
                </form>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Link href={`/account/organizations/${m.organization_id}`} className="inline-flex min-h-11 items-center text-sm text-link underline">
                    Open {m.org!.name}
                  </Link>
                  <ConfirmDelete
                    action={removeMember.bind(null, m.organization_id, skierId, "skier")}
                    label={`${name} from ${m.org!.name}`}
                    verb="Remove"
                  />
                </div>
              </div>
            </details>
          </li>
        ))}
        {mine.length === 0 && <li className="px-4 py-3 text-sm text-muted">Not in any organization.</li>}
        <li>
          {open.length === 0 ? (
            <Link href="/account/organizations/new" className="flex min-h-14 items-center px-4 font-semibold text-link active:bg-tile">
              + New organization
            </Link>
          ) : (
            <details className="group">
              <summary className="flex min-h-14 cursor-pointer list-none items-center px-4 font-semibold text-link before:hidden active:bg-tile">
                + Add to an organization
              </summary>
              <form action={joinOrganization.bind(null, skierId)} noValidate className="flex flex-col gap-2 px-4 pb-4">
                <label className="flex flex-col gap-1 text-sm font-medium">
                  Organization
                  <select name="organization_id" className={textBox}>
                    {open.map((o) => (
                      <option key={o.id} value={o.id}>
                        {o.name}
                      </option>
                    ))}
                  </select>
                </label>
                <MemberFields groups={groups} listId="groups-join" />
                <SubmitButton pendingLabel="Adding…" className={btn}>
                  Add {name}
                </SubmitButton>
                <Link href="/account/organizations/new" className="inline-flex min-h-11 items-center self-start text-sm text-link underline">
                  Or make a new organization
                </Link>
              </form>
            </details>
          )}
        </li>
      </ul>
    </section>
  );
}
