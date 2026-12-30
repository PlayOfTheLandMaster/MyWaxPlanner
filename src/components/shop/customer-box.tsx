"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useId, useState, type ReactNode } from "react";
import { fold, panel } from "@/components/fold";
import { rowClass } from "@/components/row";
import { SubmitButton } from "@/components/submit-button";
import { btn, textBox } from "@/components/ui";
import { findCustomers, type ShopCustomer } from "@/lib/shop/find-customer";

const SHOWN = 6;
const typing = { maxLength: 60, autoComplete: "off", autoCapitalize: "none", autoCorrect: "off", spellCheck: false } as const;
const idLine = (c: ShopCustomer) => (c.customer_id ? `Customer ID ${c.customer_id}` : "No Customer ID");

function Who({ c }: { c: ShopCustomer }) {
  return (
    <span className="flex min-w-0 flex-1 flex-col text-left">
      <span className="font-semibold wrap-anywhere">{c.name}</span>
      <span className="text-sm font-normal wrap-anywhere text-muted">{idLine(c)}</span>
    </span>
  );
}

/** The customers what is typed could mean, under the box. Empty is said only where nothing else will say it. */
function Matches({ customers, typed, row, sayNone = false }: { customers: ShopCustomer[]; typed: string; row: (c: ShopCustomer) => ReactNode; sayNone?: boolean }) {
  if (!typed.trim()) return null;
  const found = findCustomers(customers, typed);
  return (
    <div className="flex flex-col gap-1">
      {found.length > 0 && <ul className={panel}>{found.slice(0, SHOWN).map((c) => <li key={c.id}>{row(c)}</li>)}</ul>}
      <p role="status" className="text-sm text-muted">
        {found.length > SHOWN ? `The first ${SHOWN} of ${found.length}. Type more to find fewer.` : found.length === 0 && sayNone ? "No customer has that name or ID." : ""}
      </p>
    </div>
  );
}

/**
 * The Customer ID box at the start of a wax job (the owner's request, 30
 * December 2026): part of a name lists the customers, and a tap picks one and
 * their ID. The ID typed or scanned whole works as it always did.
 */
export function CustomerIdBox({ customers }: { customers: ShopCustomer[] }) {
  const [typed, setTyped] = useState("");
  const [picked, setPicked] = useState<ShopCustomer | null>(null);
  const id = useId();
  if (picked) {
    return (
      <div className="flex flex-col gap-1 text-sm font-medium">
        Customer
        <div className={`${fold} flex items-center gap-3 px-4 py-2 text-base`}>
          <input type="hidden" name="customer" value={picked.id} />
          <Who c={picked} />
          <button type="button" onClick={() => setPicked(null)} className="inline-flex min-h-11 shrink-0 items-center px-2 text-link underline active:opacity-70">
            Change
          </button>
        </div>
      </div>
    );
  }
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-sm font-medium">
        Customer ID, name or Ski ID
      </label>
      <input id={id} name="customer_id" value={typed} onChange={(e) => setTyped(e.target.value)} {...typing} className={textBox} />
      <Matches
        customers={customers}
        typed={typed}
        row={(c) => (
          <button
            type="button"
            onClick={() => {
              setPicked(c);
              setTyped("");
            }}
            className={`${rowClass} w-full`}
          >
            <Who c={c} />
          </button>
        )}
      />
      <span className="text-sm text-muted">Type or scan the Customer ID or Ski ID, or type part of a name. Leave it empty to see everyone or add a new customer.</span>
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
