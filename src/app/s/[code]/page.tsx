import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { headers } from "next/headers";
import QRCode from "qrcode";
import { originFrom } from "@/lib/feedback/links";
import { createClient } from "@/lib/supabase/server";
import { supabaseUrl } from "@/lib/supabase/env";
import { logoUrl } from "@/lib/organizations/logo";
import { LabelPage } from "@/components/labels/label-page";
import { WaxLines } from "@/components/labels/wax-lines";
import { btnLink } from "@/components/ui";
import { loadShop } from "@/lib/shop/load";
import { RateFirstDay, Rated } from "./rate";
import { dayInZone, isLabelCode, labelDay, labelUrl, labelWaxes, type LabelView } from "@/lib/labels/view";

// What the QR code on a shop's ski label opens, for anyone holding the ski:
// outside the (app) group and in isPublicPath. It reads no table, only
// label_view(), which leaves a private wax out unless the shop's own account is
// asking. The conditions are the ones saved with the wax job, never looked up
// again at a scan (the owner's rule).
export const metadata: Metadata = { title: "Ski label · My Wax Planner", robots: { index: false, follow: false } };

export default function SkiLabelPage({ params }: PageProps<"/s/[code]">) {
  return (
    <Suspense fallback={<p className="text-muted">Loading…</p>}>
      <Label params={params} />
    </Suspense>
  );
}

async function Label({ params }: { params: PageProps<"/s/[code]">["params"] }) {
  const { code } = await params;
  if (!isLabelCode(code)) return <Gone />;
  // The visitor's own session when there is one, so the shop sees its private wax.
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("label_view", { p_code: code });
  if (error) throw new Error("Could not open this label. Try again in a moment.");
  const v = data as LabelView | null;
  if (!v) return <Gone />;
  // The shop's own way back: the installed app has no back button (the owner was
  // stuck here). Nobody else is sent the job's id.
  const job = v.job;
  // Only for the shop, and only when it is ticked for scanning: a phone's camera does what a scanner would.
  const again = v.mine && (await loadShop())?.scan === true;
  const logo = logoUrl(supabaseUrl(), v.shop.logo_path);
  const waxedOn = v.waxed_at ? labelDay(v.waxed_at, v.time_zone, false) : null;
  return (
    <>
      {v.mine && (
        <Link href={job ? `/session/${job}` : "/history"} className="-my-2 inline-flex min-h-11 items-center self-start text-link underline">
          {job ? "← Back to the wax job" : "← Back to History"}
        </Link>
      )}
      {again && (
        <Link href={`/history/new?record=1&customer_id=/s/${code}`} className={btnLink}>
          Wax these skis again
        </Link>
      )}
    <LabelPage
      shop={v.shop}
      logo={
        logo && (
          // eslint-disable-next-line @next/next/no-img-element -- the shop's public logo
          <img src={logo} alt="" className="max-h-24 max-w-[min(100%,18rem)] rounded-lg border border-line bg-white object-contain p-2" />
        )
      }
      ski={v.ski}
      qr={v.mine && <OwnCode code={code} />}
      wax={
        <>
          <WaxLines waxes={labelWaxes(v.layers, v.initials)} waxedOn={waxedOn} waxedBy={v.waxed_by} />
          {v.hot_box && <p>Hot Box: stored warm for at least 24 hours after waxing, to ensure maximum wax penetration and longevity.</p>}
          {v.mine && v.wax_private && (
            <p className="rounded-lg bg-tile p-3 text-sm">You see the waxes because this is your label. Anyone else sees “Wax: Private”.</p>
          )}
        </>
      }
      day={v.ski_day && labelDay(v.ski_day, v.time_zone)}
      venue={v.venue}
      expected={v.expected_temp_c}
      ahead={Boolean(v.waxed_at && v.ski_day && labelDay(v.ski_day, v.time_zone, false) !== waxedOn && v.ski_day > v.waxed_at)}
      conditions={v.conditions}
      rate={rating(code, v)}
    />
    </>
  );
}

/** The same code as on the label, for the shop looking at its own page (the owner missed it here). */
async function OwnCode({ code }: { code: string }) {
  const url = labelUrl(originFrom(await headers()), code, process.env.VERCEL_ENV === "production");
  const svg = await QRCode.toString(url, { type: "svg", margin: 2, errorCorrectionLevel: "M" });
  return (
    <div className="flex items-center gap-4">
      {/* eslint-disable-next-line @next/next/no-img-element -- an SVG made on the server from the link; white behind it so it scans in dark mode */}
      <img src={`data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`} alt="The label's QR code" className="size-36 shrink-0 rounded-lg bg-white" />
      <p className="min-w-0 text-sm">The QR code on the label. Only you see it here: your customer has just scanned it.</p>
    </div>
  );
}

/** The first day, rated once by whoever has the skis (step 3 of shop accounts). The shop, signed in, sees the same questions and cannot send. */
function rating(code: string, v: LabelView) {
  if (v.rating === "off") return null;
  if (v.rating === "done" && !v.mine) return <Rated />;
  const questions = <RateFirstDay code={code} waxedAt={v.waxed_at} asksGrip={v.asks_grip} waxedDay={v.waxed_at ? dayInZone(v.waxed_at, v.time_zone) : null} preview={v.mine} />;
  if (!v.mine) return questions;
  return (
    <div className="flex flex-col gap-4">
      <p className="rounded-lg bg-tile p-3 text-sm">
        {v.rating === "done"
          ? "Preview: what your customer saw. They have rated this wax, so a scan now says only that."
          : "Preview: what your customer sees after tapping Rate your first day. They can send it once."}
      </p>
      {questions}
    </div>
  );
}

function Gone() {
  return (
    <>
      <h1 className="text-2xl font-bold">This label is not in use</h1>
      <p>The wax job it was for has been removed, or the address is not complete. Try scanning the label again.</p>
      <Link href="/" prefetch={false} className="inline-flex min-h-11 items-center self-start text-link underline">
        www.mywaxplanner.com
      </Link>
    </>
  );
}
