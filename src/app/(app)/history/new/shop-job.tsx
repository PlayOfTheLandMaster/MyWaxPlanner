import Link from "next/link";
import type { SupabaseClient } from "@supabase/supabase-js";
import { BackLink } from "@/components/nav-trail";
import { CustomerIdBox } from "@/components/shop/customer-box";
import { CustomerPick } from "@/components/shop/customer-pick";
import { TechFirst } from "@/components/shop/tech-first";
import { btn, btnLink, textBox } from "@/components/ui";
import { fold } from "@/components/fold";
import { AddCustomerForm } from "@/app/(app)/account/organizations/customer-forms";
import { addCustomerAndWax } from "@/app/(app)/account/organizations/customer-actions";
import type { FormOptions } from "@/lib/history/load";
import { inUse, jobStart, readDayWax, stillInBox } from "@/lib/shop/day-wax";
import { customersHref, type Shop } from "@/lib/shop/load";
import { loadTech } from "@/lib/shop/tech-load";
import { withCustomerId } from "@/lib/shop/customer-id";
import { NUMBER_MAX, fullName } from "@/lib/labels/shop-jobs";
import { readLabelLink } from "@/lib/labels/view";
import { readerTimeZone } from "@/lib/reader-zone";
import { shortDay } from "@/lib/shop/customers-chart";
import { loadCustomers } from "@/lib/shop/customers";
import { findCustomers, looksLikeId } from "@/lib/shop/find-customer";
import { readSkiCode, showSkiCode } from "@/lib/skis/code";
import { skisOf } from "@/lib/skis/owner";
import { blankAt } from "./blank";
import { SessionForm, type SessionInitial } from "../session-form";
import { saveShopJob } from "../shop-actions";

type Params = Record<string, string | string[] | undefined>;
type Customer = { skier_id: string; customer_id: string | null; skier: { name: string; first_name: string | null; last_name: string | null } | null };

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : (v ?? "")).trim().slice(0, NUMBER_MAX);
const label = "flex flex-col gap-1 text-sm font-medium";
const card = `${fold} flex flex-col gap-4 p-4`;
// As printed on the shop's own paperwork: no capitals or corrections of the phone's.
const number = { maxLength: NUMBER_MAX, autoComplete: "off", autoCapitalize: "none", autoCorrect: "off", spellCheck: false, className: textBox } as const;

/**
 * Record a wax job, for a shop (step 2 of shop accounts, the shops skill): who it is
 * for comes first, by Customer ID and Transaction number, then the job itself.
 * `source` is an earlier job to repeat (Wax the same way again), for the next
 * customer (the owner's request, 30 December 2026): they are chosen as always,
 * and all but the skis and the Transaction number starts as it was.
 */
export async function ShopWaxJob({
  supabase,
  shop,
  sp,
  options,
  source,
}: {
  supabase: SupabaseClient;
  shop: Shop;
  sp: Params;
  options: FormOptions;
  source: { id: string; skier_id: string | null; name: string | null; expected: number | null; hotBox: boolean; initial: SessionInitial } | null;
}) {
  const title = <h1 className="text-2xl font-bold">{source ? "Wax the same way again" : "Record a wax job"}</h1>;
  if (!shop.org) {
    return (
      <>
        <BackLink fallback="/" />
        {title}
        <section className={card}>
          <p>Add your shop first. Its customers and wax jobs are kept under it.</p>
          <Link href={customersHref(shop)} className={btnLink}>
            Add your shop
          </Link>
        </section>
      </>
    );
  }
  // Asked before the customer, and on every way in: a label scanned, a new customer, the same way again.
  const { staff, tech, failed } = await loadTech(supabase, shop.org.id);
  if (failed) throw new Error("Could not read who is waxing.");
  if (!tech) {
    return (
      <>
        <div>
          <BackLink fallback="/" />
          {title}
        </div>
        <TechFirst staff={staff} staffHref={`${customersHref(shop)}#staff`} />
      </>
    );
  }
  const typed = one(sp.customer_id);
  // A ski label scanned into the Customer ID box, or its page's Wax these skis again. Never somebody's ID.
  const scanned = readLabelLink(String((Array.isArray(sp.customer_id) ? sp.customer_id[0] : sp.customer_id) ?? "").slice(0, 200));
  const tx = one(sp.tx);
  const picked = one(sp.customer);
  const again: Record<string, string> = source ? { from: source.id } : {};
  const start = `/history/new?${new URLSearchParams({ record: "1", ...again, ...(tx && { tx }) })}`;

  let customer: Customer | null = null;
  let matches: Customer[] = [];
  // The pair itself, when its Ski ID was typed: never kept as anybody's Customer ID.
  let pair: { id: string; code: string } | null = null;
  if (UUID.test(picked)) {
    const { data, error } = await supabase
      .from("skier_organizations")
      .select("skier_id, customer_id, skier:skiers (name, first_name, last_name)")
      .eq("organization_id", shop.org.id)
      .eq("skier_id", picked)
      .maybeSingle();
    if (error) throw new Error(`Could not read the customer: ${error.message}`);
    customer = data as unknown as Customer | null;
  } else if (scanned) {
    if (shop.scan) {
      // Its own labels only, by the ordinary rules.
      const { data: made, error } = await supabase.from("ski_labels").select("pair:skis (id, code, skier_id), job:wax_sessions (skier_id, ski:skis (id, code))").eq("code", scanned).eq("organization_id", shop.org.id).maybeSingle();
      if (error) throw new Error(`Could not look for the label: ${error.message}`);
      // The pair's own label, or an older one made for one wax job.
      const own = made?.pair as unknown as { id: string; code: string; skier_id: string | null } | null;
      const job = own ? { skier_id: own.skier_id, ski: own } : (made?.job as unknown as { skier_id: string | null; ski: { id: string; code: string } | null } | null);
      if (job?.skier_id) {
        const { data: owner, error: ownerError } = await supabase
          .from("skier_organizations")
          .select("skier_id, customer_id, skier:skiers (name, first_name, last_name)")
          .eq("organization_id", shop.org.id)
          .eq("skier_id", job.skier_id)
          .maybeSingle();
        if (ownerError) throw new Error(`Could not read the customer: ${ownerError.message}`);
        customer = owner as unknown as Customer | null;
        if (customer) pair = job.ski;
      }
    }
  } else if (typed) {
    const r = await withCustomerId(supabase, shop.org.id, typed);
    if ("error" in r) throw new Error(r.error);
    matches = r.found.map((f) => ({ skier_id: f.skier_id, customer_id: f.customer_id, skier: { name: f.name, first_name: null, last_name: null } }));
    if (matches.length === 1) customer = matches[0];
    // A Customer ID comes first; then the same box takes a Ski ID.
    const code = matches.length === 0 ? readSkiCode(typed) : null;
    if (code) {
      const { data: ski, error } = await supabase.from("skis").select("id, skier_id").eq("code", code).maybeSingle();
      if (error) throw new Error(`Could not look for the Ski ID: ${error.message}`);
      if (ski?.skier_id) {
        const { data: owner, error: ownerError } = await supabase
          .from("skier_organizations")
          .select("skier_id, customer_id, skier:skiers (name, first_name, last_name)")
          .eq("organization_id", shop.org.id)
          .eq("skier_id", ski.skier_id)
          .maybeSingle();
        if (ownerError) throw new Error(`Could not read the customer: ${ownerError.message}`);
        customer = owner as unknown as Customer | null;
        if (customer) pair = { id: ski.id as string, code };
      }
    }
  }

  if (customer) {
    const id = customer.skier_id;
    const { data: before, error: beforeError } = await supabase
      .from("wax_sessions")
      .select("waxed_at")
      .eq("skier_id", id)
      .is("carried_from", null)
      .not("waxed_at", "is", null)
      .order("waxed_at", { ascending: false })
      .limit(1);
    if (beforeError) throw new Error(`Could not read their last wax job: ${beforeError.message}`);
    const last = before[0]?.waxed_at as string | undefined;
    const name = fullName(customer.skier, "Customer");
    const skis = skisOf(options.skis, id);
    // Typed at the start, for a customer who had none: kept with this job.
    const newId = !customer.customer_id && typed && !pair && !scanned ? typed : null;
    // The waxes copied are for one kind of ski, so only a pair of that kind is chosen for them.
    const fits = source ? skis.filter((k) => k.technique === source.initial.technique) : skis;
    // A returning customer may bring any pair, so the skis are chosen, never assumed (the owner's request, 30 December
    // 2026). A Ski ID typed or scanned has chosen them; a first job starts on their only pair.
    const asked = pair && skis.find((k) => k.id === pair.id);
    const only = asked ? (fits.find((k) => k.id === asked.id) ?? null) : !last && fits.length === 1 ? fits[0] : null;
    const initial: SessionInitial = source
      ? { ...source.initial, ski_id: only?.id ?? null }
      : {
          ...blankAt(null),
          occurred_at: new Date().toISOString(),
          ...(only && { ski_id: only.id, technique: only.technique }),
        };
    const kind = source?.initial.technique === "classic" ? "classic" : "skate";
    const tz = await readerTimeZone();
    const day = readDayWax(shop.org.day_wax);
    // Wax the same way again keeps the waxes of the job it came from.
    const used = inUse(day, new Date(), tz);
    const begin = !source && day && used ? jobStart(day, options.waxes) : null;
    // Not set, or cleared: the form says so, and can bring the last one back (the owner cleared it by accident and took the form for broken).
    const lastDayWax = !source && !used && stillInBox(day, options.waxes).length > 0;
    const note = [
      newId && "This Customer ID is saved with the wax job.",
      source && skis.length > 0 && fits.length === 0 && `These waxes were on ${kind} skis, and ${name} has none here yet. Add the pair below.`,
      source && asked && !only && fits.length > 0 && `These waxes were on ${kind} skis, and ${showSkiCode(pair!.code)} is not a ${kind} pair. Pick the skis below.`,
    ]
      .filter(Boolean)
      .join(" ");
    return (
      <>
        <div>
          <BackLink fallback="/">✕ Cancel</BackLink>
          {title}
        </div>
        <CustomerCard name={name} customerId={customer.customer_id ?? newId} lastWaxed={last ? `Last waxed ${shortDay(last, tz)}` : "No finished wax jobs yet"} change={start} tech={tech.name} note={note || null} />
        <SessionForm
          options={{ ...options, skis }}
          save={saveShopJob.bind(null, null)}
          initial={{ ...initial, venue_id: null }}
          submitLabel="Finish"
          cancelHref={source ? `/session/${source.id}` : "/"}
          hidden={{ record: "1", later: "1", ...(newId && { new_customer_id: newId }) }}
          shop={{ transaction: tx, expected: source?.expected ?? begin?.expected ?? null, expectedFor: begin?.expectedFor, hotBox: source?.hotBox ?? false, finished: false, dayWax: begin?.layers, lastDayWax }}
          skiOwner={id}
          skiOwnerName={name}
          draftName={`shop:${id}:${source?.id ?? tx}${pair ? `:${pair.code}` : ""}`}
        />
      </>
    );
  }

  const asked = sp.customer_id !== undefined || picked !== "";
  if (!asked) {
    // When each was last waxed for, from the latest jobs: a line beside a name, so a failed read only leaves it out.
    const [people, recent, tz] = await Promise.all([
      loadCustomers(supabase, shop.org.id),
      supabase.from("wax_sessions").select("skier_id, waxed_at").is("carried_from", null).not("waxed_at", "is", null).order("waxed_at", { ascending: false }).limit(1000),
      readerTimeZone(),
    ]);
    const last = new Map<string, string>();
    for (const r of recent.data ?? []) if (r.skier_id && !last.has(r.skier_id)) last.set(r.skier_id, `waxed ${shortDay(r.waxed_at, tz)}`);
    return (
      <>
        <div>
          <BackLink fallback="/" />
          {title}
        </div>
        <form action="/history/new" className={card}>
          <input type="hidden" name="record" value="1" />
          {source && (
            <>
              <input type="hidden" name="from" value={source.id} />
              <p>Who is next? The waxes{source.expected !== null && ", temperature"} and the rest are copied from {source.name ? `${source.name}'s` : "the last"} wax job. You can change them.</p>
            </>
          )}
          <CustomerIdBox customers={people.map((c) => ({ ...c, last: last.get(c.id) }))} scan={shop.scan} />
          <label className={label}>
            Transaction number
            <input name="tx" defaultValue={tx} {...number} />
            <span className="font-normal text-muted">Optional. You can add it on the next screen.</span>
          </label>
          <button type="submit" className={btn}>
            Continue
          </button>
        </form>
      </>
    );
  }

  const customers = await loadCustomers(supabase, shop.org.id);
  // Part of a name, sent without picking from the list: the same customers, to pick from here.
  const sameId = matches.length > 1;
  const named = sameId ? customers.filter((c) => matches.some((m) => m.skier_id === c.id)) : scanned ? [] : findCustomers(customers, typed);
  // A name typed in the box is never offered as somebody's ID.
  const newId = named.length === 0 && !scanned && looksLikeId(typed) ? typed : "";
  const people = (named.length > 0 ? named : customers).map((c) => ({
    ...c,
    // The typed number goes along only for somebody who has none.
    href: `/history/new?${new URLSearchParams({ record: "1", ...again, customer: c.id, ...(tx && { tx }), ...(newId && !c.customer_id && { customer_id: newId }) })}`,
  }));
  const pick = people.length > 0 && (
    <section aria-labelledby="pick-h" className="flex flex-col gap-2">
      <h2 id="pick-h">{named.length > 0 || scanned ? "Pick the customer" : "Or pick a customer"}</h2>
      <CustomerPick customers={people} />
    </section>
  );
  return (
    <>
      <div>
        <Link href={start} className="inline-flex min-h-11 items-center text-sm text-link underline">
          ← Customer ID
        </Link>
        {title}
      </div>
      {sameId && (
        <p role="status" className={`${fold} p-4`}>
          More than one customer has the ID {typed}. Pick the right one.
        </p>
      )}
      {scanned && (
        <p role="status" className={`${fold} p-4`}>
          {shop.scan ? "That label is not one of yours, or it was deleted." : "That is a ski label, and label scanning is not switched on for your shop."} Pick the customer below, or go back and type their Customer ID.
        </p>
      )}
      {(named.length > 0 || scanned) && pick}
      {!sameId && (
        <section aria-labelledby="new-h" className="flex flex-col gap-2">
          <h2 id="new-h">{named.length > 0 || scanned ? "Or a new customer" : "New customer"}</h2>
          <div className={card}>
            {typed && !scanned && named.length === 0 && <p role="status">No customer or skis have the ID or name {typed} yet. Add them here.</p>}
            <AddCustomerForm save={addCustomerAndWax.bind(null, shop.org.id, tx, source?.id ?? "")} customerId={newId} submitLabel="Add and continue" />
          </div>
        </section>
      )}
      {named.length === 0 && !scanned && pick}
    </>
  );
}

/** Whose job this is, at the head of the form. */
export function CustomerCard({ name, customerId, lastWaxed, change, tech, note }: { name: string; customerId: string | null; /** Their last wax job, on a new one only. */ lastWaxed?: string; change: string | null; /** Who is waxing, picked on Today. */ tech?: string; note?: string | null }) {
  return (
    <section aria-label="Customer" className={`${fold} flex items-center gap-3 px-4 py-3`}>
      <div className="min-w-0 flex-1">
        <p className="font-display text-xl font-semibold wrap-anywhere">{name}</p>
        <p className="text-sm wrap-anywhere text-muted">{customerId ? `Customer ID ${customerId}` : "No Customer ID"}</p>
        {(lastWaxed || tech) && <p className="text-sm wrap-anywhere text-muted">{[lastWaxed, tech && `Tech: ${tech}`].filter(Boolean).join(" · ")}</p>}
        {note && <p className="text-sm text-muted">{note}</p>}
      </div>
      {change && (
        <Link href={change} className="inline-flex min-h-11 shrink-0 items-center px-2 text-link underline">
          Change
        </Link>
      )}
    </section>
  );
}
