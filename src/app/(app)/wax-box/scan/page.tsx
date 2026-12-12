import { Suspense } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { BackLink } from "@/components/nav-trail";
import { createClient } from "@/lib/supabase/server";
import { scanAvailable } from "@/lib/wax-scan/available";
import { ScanFlow } from "./scan-flow";

export const metadata: Metadata = { title: "Scan a group of waxes · My Wax Planner" };

export default function ScanPage({ searchParams }: PageProps<"/wax-box/scan">) {
  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-6 px-4 py-6">
      <div>
        <BackLink fallback="/wax-box/add" />
        <h1 className="text-2xl font-bold">Scan a group of waxes</h1>
        <p className="text-sm text-muted">
          Photograph several waxes at once. The app reads each label, finds the wax on the shared list, and asks you to check each one
          before anything goes into your box.
        </p>
      </div>
      <Suspense fallback={<p className="text-muted">Loading…</p>}>
        <Scan searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function Scan({ searchParams }: { searchParams: PageProps<"/wax-box/scan">["searchParams"] }) {
  const supabase = await createClient();
  if (!(await scanAvailable(supabase))) {
    return (
      <p className="rounded-xl border border-line bg-surface p-4">
        Scanning waxes is not switched on.{" "}
        <Link href="/wax-box/add" className="text-link underline">
          Add a wax
        </Link>{" "}
        the usual way instead.
      </p>
    );
  }
  const none = (await searchParams).none === "1";
  return <ScanFlow nothingPicked={none} />;
}
