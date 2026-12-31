import Link from "next/link";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Membership } from "@/lib/organizations/load";
import { findByNumber } from "@/lib/labels/load-jobs";
import { finishingGlide, waxedOn } from "@/lib/labels/shop-jobs";
import { labelDay } from "@/lib/labels/view";
import { CustomerFind } from "@/components/shop/customer-box";
import { loadCustomers } from "@/lib/shop/customers";
import { findCustomers } from "@/lib/shop/find-customer";
import { panel } from "@/components/fold";
import { DownloadJobs } from "./download-jobs";
import { loadSay } from "@/lib/shop/load";

/**
 * A shop's wax jobs by its own numbers: find one, or take them all as a spreadsheet. For accounts that may make ski labels.
 * A shop account has it on History (the owner's call, 29 December 2026): on Customers it read as the start of a new wax job.
 */
export async function ShopJobs({
  supabase,
  organizationId,
  members,
  names,
  me,
  find,
  today,
  timeZone,
  onHistory = false,
}: {
  supabase: SupabaseClient;
  organizationId: string;
  members: Membership[];
  names: Map<string, string>;
  me: string;
  find: string;
  today: string;
  timeZone: string;
  onHistory?: boolean;
}) {
  const say = await loadSay();
  const org = `/account/organizations/${organizationId}`;
  const here = onHistory ? "/history" : org;
  const customers = await loadCustomers(supabase, organizationId);
  const named = new Set(findCustomers(customers, find).map((c) => c.id));
  const found = find ? await findByNumber(supabase, organizationId, members, find, named) : null;
  return (
    <section aria-labelledby="jobs" className="flex flex-col gap-2">
      <h2 id="jobs" className="text-xl font-semibold">
        {onHistory ? "Find a past wax job" : "Wax jobs"}
      </h2>
      <div className={panel}>
        <form action={here} className="flex flex-col gap-2 p-4">
          <label htmlFor="find" className="text-sm font-medium">
            Customer ID, name or Transaction number
          </label>
          <CustomerFind key={find} id="find" customers={customers} to="/history?skier=CUSTOMER&period=all" initial={find} />
          <p className="text-sm text-muted">Type it, or scan a number with a barcode scanner. Part of a name or number is enough.</p>
        </form>
        {found?.customers.map((m) => (
          <div key={m.skier_id} className="px-4 py-2">
            <p className="font-semibold">{names.get(m.skier_id) ?? say("A skier")}</p>
            <p className="text-sm wrap-anywhere text-muted">{m.customer_id ? `Customer ID ${m.customer_id}` : "No Customer ID"}</p>
            <div className="flex flex-wrap gap-x-5">
              <Link href={`/wax-box/skis?skier=${m.skier_id}`} className="inline-flex min-h-11 items-center text-link underline">
                Skis
              </Link>
              <Link href={`/history?skier=${m.skier_id}&period=all`} className="inline-flex min-h-11 items-center text-link underline">
                {onHistory ? "Wax jobs" : "Rated wax jobs"}
              </Link>
            </div>
          </div>
        ))}
        {found?.jobs.map((j) => (
          <Link key={j.id} href={`/session/${j.id}`} className="flex min-h-14 flex-col justify-center px-4 py-2 active:bg-tile">
            <span className="font-semibold">
              {[(j.skier_id && names.get(j.skier_id)) || (j.skier?.name ?? me), j.ski?.name].filter(Boolean).join(" · ")}
            </span>
            <span className="text-sm text-muted">
              {[j.waxed_at || j.glide_rating || j.grip_rating ? `Waxed ${labelDay(waxedOn(j), timeZone, false)}` : "Not waxed yet", finishingGlide(j.layers)].filter(Boolean).join(" · ")}
            </span>
            {j.transaction_no && <span className="text-sm wrap-anywhere text-muted">Transaction {j.transaction_no}</span>}
          </Link>
        ))}
        {found && (
          <div role="status" className="flex flex-wrap items-center justify-between gap-x-4 px-4 py-1 text-sm">
            <span>
              {found.customers.length + found.jobs.length === 0
                ? `Nothing here has the name or number “${find}”.`
                : found.more
                  ? "The newest 50 wax jobs. A longer number finds fewer."
                  : `${found.jobs.length} ${found.jobs.length === 1 ? "wax job" : "wax jobs"}`}
            </span>
            <Link href={here} className="inline-flex min-h-11 items-center text-link underline">
              Clear
            </Link>
          </div>
        )}
        <details>
          <summary className="flex min-h-14 cursor-pointer items-center px-4 font-semibold text-link active:bg-tile">Download past wax jobs as an Excel file</summary>
          <div className="flex flex-col gap-3 px-4 pb-4">
            <p className="text-sm text-muted">Every wax job on these days{onHistory ? "" : ", rated or not"}, with your numbers and each {say("skier's")} full name.</p>
            <DownloadJobs href={`${org}/export`} from={`${today.slice(0, 8)}01`} to={today} />
          </div>
        </details>
      </div>
    </section>
  );
}
