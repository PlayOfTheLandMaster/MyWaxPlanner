import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isAdmin } from "@/lib/learn/load";
import { loadSources, loadWaxCounts, readerDate } from "@/lib/sources/load";
import { sourcesCsv } from "@/lib/sources/sources";

/** "Download as spreadsheet" on Admin → Sources. The database shows the rows to an admin only. */
export async function GET() {
  const supabase = await createClient();
  if (!(await isAdmin(supabase))) return new NextResponse("Not found", { status: 404 });
  const [sources, today] = await Promise.all([loadSources(supabase), readerDate()]);
  const { counts } = await loadWaxCounts(supabase, sources);
  return new NextResponse(sourcesCsv(sources, counts, today), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="wax-planner-sources-${today}.csv"`,
      "Cache-Control": "private, no-store",
    },
  });
}
