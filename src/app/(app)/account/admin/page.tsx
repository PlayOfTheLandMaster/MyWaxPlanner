import { Suspense } from "react";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { BackLink } from "@/components/nav-trail";
import { panel } from "@/components/fold";
import { Row } from "@/components/row";
import { pageMain } from "@/components/ui";
import { createClient } from "@/lib/supabase/server";
import { isAdmin } from "@/lib/learn/load";
import { scanAvailable } from "@/lib/wax-scan/available";
import { Invitations } from "./invitations";

export const metadata: Metadata = { title: "Admin · My Wax Planner" };

/**
 * Everything only the admin can do, in one place, opened from Account (the
 * owner's request, 22 December 2026). It links to the screens each thing is
 * done on; the database's rules, not this page, are what refuse anyone else.
 */
export default function AdminPage() {
  return (
    <main className={pageMain}>
      <div>
        <BackLink fallback="/account" />
        <h1 className="text-2xl font-bold">Admin</h1>
      </div>
      <Suspense fallback={<p className="text-muted">Loading…</p>}>
        <Admin />
      </Suspense>
    </main>
  );
}

async function Admin() {
  const supabase = await createClient();
  if (!(await isAdmin(supabase))) notFound();
  const [feedback, scan] = await Promise.all([
    supabase.from("app_feedback").select("id", { count: "exact", head: true }),
    scanAvailable(supabase),
  ]);
  const n = feedback.count ?? 0;
  return (
    <>
      <section aria-labelledby="people" className="flex flex-col gap-2">
        <h2 id="people" className="text-xl font-semibold">
          People
        </h2>
        <div className={panel}>
          <Row
            href="/account/admin/feedback"
            title="Feedback"
            detail={feedback.error ? "The number could not be loaded" : n === 0 ? "None yet" : `${n} ${n === 1 ? "message" : "messages"}`}
          />
        </div>
        <Invitations />
      </section>

      <section aria-labelledby="waxes" className="flex flex-col gap-2">
        <h2 id="waxes" className="text-xl font-semibold">
          Shared waxes
        </h2>
        <div className={panel}>
          <Row href="/account/waxes" title="Wax details" detail="Iron, snow types, humidity and fluoro" />
          <Row href="/wax-box" title="Pictures for everyone" detail="Open a wax, then Picture for everyone" />
          {scan && <Row href="/wax-box/scan" title="Scan a group of waxes" detail="On trial" />}
        </div>
      </section>

      <section aria-labelledby="learn" className="flex flex-col gap-2">
        <h2 id="learn" className="text-xl font-semibold">
          Learn
        </h2>
        <div className={panel}>
          <Row href="/learn/add" title="Add a video" />
          <Row href="/learn?tab=videos" title="Videos" detail="Open one to edit or delete it" />
          <Row href="/learn" title="Notes" detail="Open one of yours to publish it" />
        </div>
      </section>

      <section aria-labelledby="places" className="flex flex-col gap-2">
        <h2 id="places" className="text-xl font-semibold">
          Places
        </h2>
        <div className={panel}>
          <Row href="/venues" title="Venues" detail="The ones you add are shared with everyone" />
        </div>
      </section>
    </>
  );
}
