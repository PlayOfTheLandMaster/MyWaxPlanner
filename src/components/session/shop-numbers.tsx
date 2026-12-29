import Link from "next/link";
import type { SupabaseClient } from "@supabase/supabase-js";
import { mayUseNumbers } from "@/lib/labels/allowed";
import { saveNumbers } from "@/app/(app)/session/label-actions";
import { ShopNumbersForm } from "./shop-numbers-form";

type Place = { organization_id: string; customer_id: string | null; organization: { name: string; kind: string; archived_at: string | null } | null };

/**
 * The shop's own numbers for this wax job: its Transaction number, and the
 * skier's Customer ID in the shop. Only the account sees them; the label's page
 * is never sent them. For accounts that may make ski labels; a number already
 * there keeps its card.
 */
export async function ShopNumbers({ supabase, sessionId, userId, skierId, skierName }: { supabase: SupabaseClient; sessionId: string; userId: string; skierId: string | null; skierName: string }) {
  const [allowed, job, label, places] = await Promise.all([
    mayUseNumbers(supabase, userId),
    supabase.from("wax_sessions").select("transaction_no").eq("id", sessionId).maybeSingle(),
    supabase.from("ski_labels").select("organization_id").eq("session_id", sessionId).maybeSingle(),
    skierId
      ? supabase.from("skier_organizations").select("organization_id, customer_id, organization:organizations (name, kind, archived_at)").eq("skier_id", skierId).returns<Place[]>()
      : null,
  ]);
  const transaction = (job.data?.transaction_no as string | null | undefined) ?? null;
  const all = places?.data ?? [];
  if (!allowed && !transaction && !all.some((p) => p.customer_id)) return null;
  if (job.error || label.error || places?.error) {
    return <p className="rounded-xl border border-line bg-surface p-4 text-sm text-muted">Could not load the shop&apos;s numbers.</p>;
  }
  // The shop on the label, else a shop the skier is in, else any organization of theirs in use.
  const open = all.filter((p) => !p.organization?.archived_at);
  const place = all.find((p) => p.organization_id === label.data?.organization_id) ?? open.find((p) => p.organization?.kind === "shop") ?? open[0] ?? null;
  const shown = [place?.customer_id && `Customer ${place.customer_id}`, transaction && `Transaction ${transaction}`].filter(Boolean).join(" · ");
  return (
    <details className="rounded-xl border border-line bg-surface">
      <summary className="flex min-h-11 cursor-pointer items-center gap-2 px-4 py-2">
        <span className="min-w-0">
          <span className="block font-semibold">Shop numbers</span>
          <span className="block text-sm wrap-anywhere text-muted">{shown || "Customer ID and Transaction number"}</span>
        </span>
      </summary>
      <div className="flex flex-col gap-3 px-4 pb-4">
        <ShopNumbersForm
          save={saveNumbers.bind(null, sessionId, skierId, place?.organization_id ?? null)}
          customer={place ? { value: place.customer_id, hint: `${skierName}'s number at ${place.organization?.name ?? "your shop"}. It is kept for the next wax job.` } : null}
          transaction={transaction}
        />
        {!place && skierId && (
          <p className="text-sm text-muted">
            For a Customer ID, first add {skierName} to your shop, on{" "}
            <Link href={`/account/skiers/${skierId}#organizations`} className="text-link underline">
              their page
            </Link>
            .
          </p>
        )}
        <p className="text-sm text-muted">Only your account sees these. They are never on the label or the page it opens.</p>
      </div>
    </details>
  );
}
