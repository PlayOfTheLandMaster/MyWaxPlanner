"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useId, useRef, useState, useTransition, type ReactNode } from "react";
import { fold, panel } from "@/components/fold";
import { rowClass } from "@/components/row";
import { SubmitButton } from "@/components/submit-button";
import { btn, textBox } from "@/components/ui";
import { findCustomers, type ShopCustomer } from "@/lib/shop/find-customer";

const SHOWN = 6;
// A label's link is longer than any Customer ID, on a preview above all.
export const LINK_MAX = 200;
const typing = { maxLength: 60, autoComplete: "off", autoCapitalize: "none", autoCorrect: "off", spellCheck: false } as const;
const idLine = (c: ShopCustomer) => (c.customer_id ? `Customer ID ${c.customer_id}` : "No Customer ID");

function Who({ c }: { c: ShopCustomer }) {
  return (
    <span className="flex min-w-0 flex-1 flex-col text-left">
      <span className="font-semibold wrap-anywhere">{c.name}</span>
      <span className="text-sm font-normal wrap-anywhere text-muted">{c.last ? `${c.customer_id ?? "No Customer ID"} · ${c.last}` : idLine(c)}</span>
    </span>
  );
}

/** The customers what is typed could mean, under the box. Empty is said only where nothing else will say it. */
function Matches({ customers, typed, row, sayNone = false, foot }: { customers: ShopCustomer[]; typed: string; row: (c: ShopCustomer) => ReactNode; sayNone?: boolean; /** One more row, under the customers. */ foot?: ReactNode }) {
  if (!typed.trim()) return null;
  const found = findCustomers(customers, typed);
  return (
    <div className="flex flex-col gap-1">
      {found.length > 0 && <ul className={panel}>{found.slice(0, SHOWN).map((c) => <li key={c.id}>{row(c)}</li>)}{foot && <li>{foot}</li>}</ul>}
      <p role="status" className="text-sm text-muted">
        {found.length > SHOWN ? `The first ${SHOWN} of ${found.length}. Type more to find fewer.` : found.length === 0 && sayNone ? "No customer has that name or ID." : ""}
      </p>
    </div>
  );
}

/**
 * The Customer ID box at the start of a wax job (the owner's request, 30
 * December 2026): part of a name lists the customers, and a tap goes straight to
 * their wax job (31 December: it had stopped for Continue). The ID typed or scanned whole works as it always did.
 */
export function CustomerIdBox({ customers, scan }: { customers: ShopCustomer[]; /** Ticked Label scanning. */ scan: boolean }) {
  const [typed, setTyped] = useState("");
  const [going, setGoing] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const box = useRef<HTMLInputElement>(null);
  const router = useRouter();
  const id = useId();
  // The form's other fields go along; what is typed does not: it is part of a name, never this customer's ID.
  const open = (change: Record<string, string>) => {
    const q = new URLSearchParams();
    const form = box.current?.form;
    if (form) for (const [k, v] of new FormData(form)) if (k !== "customer_id" && typeof v === "string" && v.trim()) q.set(k, v.trim());
    for (const [k, v] of Object.entries(change)) q.set(k, v);
    setGoing(change.customer ?? "");
    start(() => router.push(`/history/new?${q}`));
  };
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-sm font-medium">
        Customer ID, name or Ski ID
      </label>
      <input ref={box} id={id} name="customer_id" value={typed} onChange={(e) => setTyped(e.target.value)} {...typing} maxLength={LINK_MAX} className={textBox} />
      <Matches
        customers={customers}
        typed={typed}
        row={(c) => (
          // Not a submit button: Enter would press the first name in the list.
          <button type="button" disabled={pending} onClick={() => open({ customer: c.id })} className={`${rowClass} w-full`}>
            <Who c={c} />
            <span aria-hidden className={pending && going === c.id ? "text-sm text-muted" : "text-xl text-muted"}>
              {pending && going === c.id ? "Opening…" : "›"}
            </span>
          </button>
        )}
        foot={
          <button type="button" disabled={pending} onClick={() => open({ customer_id: "" })} className={`${rowClass} w-full text-link underline`}>
            + Add a new customer
          </button>
        }
      />
      <span className="text-sm text-muted">Type or scan the Customer ID or Ski ID, or type part of a name. Leave it empty to see everyone or add a new customer.</span>
      {/* Kept quiet, and greyed until an admin ticks it (the owner's request): nothing to tap either way, as a scanner types into the box. */}
      <span className={`mt-1 inline-flex items-center gap-2 text-sm ${scan ? "text-muted" : "text-muted opacity-60"}`}>
        <svg viewBox="0 0 24 24" aria-hidden className="size-5 shrink-0" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round">
          <path d="M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3M4 12h16" />
        </svg>
        {scan ? "Or tap the box and scan the skis' label." : "Scan the skis' label · not switched on"}
      </span>
    </div>
  );
}

/** The search box of History's Find: a customer listed here opens their wax jobs; Find still looks for the number. */
export function CustomerFind({ id, customers, to, initial }: { id: string; customers: ShopCustomer[]; to: string; initial: string }) {
  const [typed, setTyped] = useState(initial);
  // What was already looked for has its answer below the box.
  const fresh = typed.trim() === initial.trim() ? "" : typed;
  return (
    <div className="flex flex-col gap-2">
      <div className="flex gap-2">
        <input id={id} name="find" type="search" value={typed} onChange={(e) => setTyped(e.target.value)} {...typing} className={`${textBox} min-w-0 flex-1`} />
        <SubmitButton pendingLabel="Finding…" className={btn}>
          Find
        </SubmitButton>
      </div>
      <Matches customers={customers} typed={fresh} row={(c) => <GoTo c={c} to={to} after={() => setTyped("")} />} />
    </div>
  );
}

const goTo = (to: string, c: ShopCustomer) => to.replace(CUSTOMER, c.id);
/** Stands for the customer's id in `to`: a link pattern can cross from the server, a function cannot. */
const CUSTOMER = "CUSTOMER";

function GoTo({ c, to, after }: { c: ShopCustomer; to: string; after: () => void }) {
  return (
    <Link href={goTo(to, c)} onClick={after} className={rowClass}>
      <Who c={c} />
      <span aria-hidden className="text-xl text-muted">
        ›
      </span>
    </Link>
  );
}

/** A shop's way to show one customer's things, in place of a row of everybody's photos. `to` has CUSTOMER where the id goes. */
export function CustomerSearch({ customers, to }: { customers: ShopCustomer[]; to: string }) {
  const [typed, setTyped] = useState("");
  const router = useRouter();
  const id = useId();
  return (
    <form
      role="search"
      onSubmit={(e) => {
        // Enter, as a barcode scanner sends: the whole ID, or the only one it could be.
        e.preventDefault();
        const found = findCustomers(customers, typed);
        const exact = found.filter((c) => c.customer_id?.toLowerCase() === typed.trim().toLowerCase());
        const one = exact.length === 1 ? exact[0] : found.length === 1 ? found[0] : null;
        if (!one) return;
        setTyped("");
        router.push(goTo(to, one));
      }}
      className={`${fold} flex flex-col gap-1 p-4`}
    >
      <label htmlFor={id} className="text-sm font-medium">
        Customer ID or name
      </label>
      <input id={id} type="search" value={typed} onChange={(e) => setTyped(e.target.value)} {...typing} className={textBox} />
      <Matches customers={customers} typed={typed} row={(c) => <GoTo c={c} to={to} after={() => setTyped("")} />} sayNone />
    </form>
  );
}
