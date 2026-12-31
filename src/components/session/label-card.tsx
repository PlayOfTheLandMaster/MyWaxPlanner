import Link from "next/link";
import { headers } from "next/headers";
import QRCode from "qrcode";
import type { SupabaseClient } from "@supabase/supabase-js";
import { originFrom } from "@/lib/feedback/links";
import { labelFilename, labelUrl, readInitials } from "@/lib/labels/view";
import { deleteLabel, saveLabel } from "@/app/(app)/session/label-actions";
import { findLabel } from "@/lib/labels/find";
import { mayUseLabels } from "@/lib/labels/allowed";
import { loadShop } from "@/lib/shop/load";
import { ConfirmDelete } from "@/components/confirm-delete";
import { btnSecondaryLink } from "@/components/ui";
import { LabelForm } from "./label-form";
import { LabelPrint } from "./label-print";

/**
 * The ski label of a wax job's pair, printed once: a scan shows the pair's latest
 * wax job (an older label shows only the job it was made for). For an admin and any account ticked for labels on
 * Admin → Each account, which the database holds to; unticked, a label already
 * made keeps its card.
 */
export async function LabelCard({ supabase, sessionId, userId, skierId, skierName, printed = false }: { supabase: SupabaseClient; sessionId: string; userId: string; skierId: string | null; skierName: string; /** Just saved, and the pair had its label already. */ printed?: boolean }) {
  const [found, allowed, asShop] = await Promise.all([
    findLabel(supabase, sessionId),
    mayUseLabels(supabase, userId),
    loadShop(),
  ]);
  const { label, skiId } = found;
  if (!label && !allowed) return null;
  const [orgs, memberships] = await Promise.all([
    supabase.from("organizations").select("id, name, kind, website, archived_at").order("name"),
    skierId ? supabase.from("skier_organizations").select("organization_id").eq("skier_id", skierId) : null,
  ]);
  const head = (
    <h2 id="label-h" className="font-semibold">
      Ski label
    </h2>
  );
  const card = "flex flex-col gap-3 rounded-xl border border-line bg-surface p-4";
  // A side part of the page: say what could not be loaded rather than take the page down.
  if (found.failed || orgs.error || memberships?.error) {
    return (
      <section className={card}>
        {head}
        <p className="text-sm text-muted">Could not load this wax job&apos;s label.</p>
      </section>
    );
  }
  // An archived shop is offered only where a label already names it.
  const shops = (orgs.data ?? []).filter((o) => !o.archived_at || o.id === label?.organization_id);
  if (shops.length === 0) {
    return (
      <section className={card}>
        {head}
        <p className="text-sm text-muted">A label carries your shop&apos;s name, so add the shop first.</p>
        <Link href="/account/organizations/new" className={`${btnSecondaryLink} self-start`}>
          + Add your shop
        </Link>
      </section>
    );
  }
  if (!label) {
    const own = new Set((memberships?.data ?? []).map((m) => m.organization_id as string));
    // The skier's own organization, else a shop, else the first.
    const pick = shops.find((o) => own.has(o.id)) ?? shops.find((o) => o.kind === "shop") ?? shops[0];
    return (
      <details className="rounded-xl border border-line bg-surface">
        <summary className="flex min-h-11 cursor-pointer items-center px-4 font-semibold">Make a ski label</summary>
        <div className="flex flex-col gap-3 px-4 pb-4">
          <p className="text-sm text-muted">{skiId ? "One label for these skis, printed once. Anyone who scans it sees your shop and their latest wax job." : "A QR code for this wax job. Anyone who scans it sees your shop, the waxes and the conditions they were waxed for."}</p>
          <LabelForm
            save={saveLabel.bind(null, sessionId, null)}
            shops={shops.map((o) => ({ id: o.id, name: o.name }))}
            initial={{ organization_id: pick.id, initials: readInitials(skierName) ?? "", wax_private: false }}
            submitLabel="Make the label"
          />
        </div>
      </details>
    );
  }

  const url = labelUrl(originFrom(await headers()), label.code, process.env.VERCEL_ENV === "production");
  const svg = await QRCode.toString(url, { type: "svg", margin: 2, errorCorrectionLevel: "M" });
  const shop = shops.find((o) => o.id === label.organization_id);
  return (
    <section aria-labelledby="label-h" className={card}>
      {head}
      <div className="flex items-center gap-4">
        {/* eslint-disable-next-line @next/next/no-img-element -- an SVG made on the server from the link; white behind it so it scans in dark mode */}
        <img src={`data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`} alt="The label's QR code" className="size-36 shrink-0 rounded-lg bg-white" />
        <div className="min-w-0 text-sm">
          <p className="text-base font-semibold">{label.initials}</p>
          <p className="break-words">{shop?.name}</p>
          <p className="text-muted">{label.wax_private ? "Wax kept private" : "Wax shown"}</p>
        </div>
      </div>
      {shop && !shop.website && (
        <p className="text-sm text-muted">
          No website yet. Add it on{" "}
          <Link href={`/account/organizations/${shop.id}?edit=1`} className="text-link underline">
            {shop.name}&apos;s page
          </Link>
          .
        </p>
      )}
      {label.ski_id && (
        <p className="text-sm">{found.newer ? "These skis have been waxed again since: a scan shows the latest wax job, not this one." : "Print it once and leave it on the skis: a scan always shows their latest wax job."}</p>
      )}
      <LabelPrint again={printed} url={`/session/${sessionId}/label`} filename={labelFilename(label.initials, null)} />
      <Link href={`/s/${label.code}`} prefetch={false} className={btnSecondaryLink}>
        {/* The owner's words for a shop; no one else's label takes a rating. */}
        {asShop ? "Preview the rating screen" : "See the page it opens"}
      </Link>
      <details>
        <summary className="flex min-h-11 cursor-pointer items-center text-link">Change this label</summary>
        <div className="flex flex-col gap-3 pt-1">
          <LabelForm
            save={saveLabel.bind(null, sessionId, label.code)}
            initial={label}
            submitLabel="Save"
          />
          <p className="text-sm text-muted">The QR code stays the same, so a printed label keeps working.{label.ski_id ? " Private hides the waxes of every wax job on these skis." : ""}</p>
          <div className="flex items-center justify-between gap-3 border-t border-line pt-2">
            <p className="text-sm text-muted">Deleted, a scan says the label is not in use.</p>
            <ConfirmDelete action={deleteLabel.bind(null, label.code)} label="this label" />
          </div>
        </div>
      </details>
    </section>
  );
}
