import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { loadSkierContext } from "@/lib/skiers/current";
import { loadMemberships, loadOrganization } from "@/lib/organizations/load";
import { mayUseNumbers } from "@/lib/labels/allowed";
import { jobsBetween } from "@/lib/labels/load-jobs";
import { JOB_HEADERS, jobRows, jobsFilename, readDay } from "@/lib/labels/shop-jobs";
import { XLSX_TYPE, xlsx } from "@/lib/xlsx/write";
import { safeTimeZone } from "@/lib/history/csv";
import { loadSay } from "@/lib/shop/load";

// Download wax jobs on an organization's page: the shop's own numbers beside
// each wax job, with whole names. Every read goes through Row Level Security as
// the signed-in user, so it can only ever contain their own rows.
export async function GET(request: NextRequest, ctx: RouteContext<"/account/organizations/[id]/export">) {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return NextResponse.redirect(new URL("/login", request.url));
  const { id } = await ctx.params;
  const q = request.nextUrl.searchParams;
  const [a, b] = [readDay(q.get("from")), readDay(q.get("to"))];
  if (!a || !b) return plain("Choose both dates, then download again.", 400);
  const [from, to] = a <= b ? [a, b] : [b, a];
  const timeZone = safeTimeZone(q.get("tz"));
  try {
    const [allowed, org, members, who] = await Promise.all([mayUseNumbers(supabase, auth.user.id), loadOrganization(supabase, id), loadMemberships(supabase, id), loadSkierContext()]);
    if (!allowed || !org) return plain("Not found.", 404);
    const say = await loadSay();
    const jobs = await jobsBetween(supabase, id, members, from, to, timeZone);
    const ids = new Map(members.flatMap((m) => (m.customer_id ? [[m.skier_id, m.customer_id] as const] : [])));
    return new NextResponse(new Uint8Array(xlsx("Wax jobs", JOB_HEADERS.map(say), jobRows(jobs, ids, timeZone, who.me))), {
      headers: {
        "Content-Type": XLSX_TYPE,
        "Content-Disposition": `attachment; filename="${jobsFilename(from, to)}"`,
        "Cache-Control": "private, no-store",
      },
    });
  } catch {
    return plain("Could not make the spreadsheet. Go back and try again.", 500);
  }
}

function plain(message: string, status: number) {
  return new NextResponse(message, { status, headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" } });
}
