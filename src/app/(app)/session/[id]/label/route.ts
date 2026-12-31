import type { NextRequest } from "next/server";
import sharp from "sharp";
import { createClient } from "@/lib/supabase/server";
import { originFrom } from "@/lib/feedback/links";
import { labelPdf } from "@/lib/labels/print";
import { findLabel } from "@/lib/labels/find";
import { showSkiCode } from "@/lib/skis/code";
import { labelFilename, labelShortDay, labelUrl } from "@/lib/labels/view";

// A wax job's ski label as a PDF to print. Read through Row Level Security, so
// only the account that made the label can print it.

export async function GET(request: NextRequest, ctx: RouteContext<"/session/[id]/label">) {
  const { id } = await ctx.params;
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return new Response("Sign in to print a label.", { status: 401 });
  if (!/^[0-9a-f-]{36}$/i.test(id)) return new Response("This wax job has no label.", { status: 404 });
  const { label: l, failed } = await findLabel(supabase, id);
  if (failed) return new Response("Could not load the label. Try again.", { status: 500 });
  if (!l) return new Response("This wax job has no label.", { status: 404 });
  const [shops, session] = await Promise.all([
    supabase.from("organizations").select("name, logo_path").eq("id", l.organization_id).maybeSingle(),
    supabase.from("wax_sessions").select("waxed_at, ski:skis (code)").eq("id", id).maybeSingle(),
  ]);
  if (shops.error || session.error || !shops.data) return new Response("Could not load the label. Try again.", { status: 500 });
  const shop = shops.data;
  const ski = session.data?.ski as unknown as { code: string } | null;
  const waxed = session.data?.waxed_at ? labelShortDay(session.data.waxed_at, l.time_zone) : null;
  const under = l.ski_id ? ski && `Ski ID ${showSkiCode(ski.code)}` : waxed;
  const pdf = await labelPdf(
    {
      shop: shop.name,
      initials: l.initials,
      under,
      url: labelUrl(originFrom(request.headers), l.code, process.env.VERCEL_ENV === "production"),
      logo: shop.logo_path ? await greyLogo(supabase, shop.logo_path) : null,
    },
    request.nextUrl.searchParams.get("paper") === "letter" ? "letter" : "label",
  );
  return new Response(new Uint8Array(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Cache-Control": "private, no-store",
      "Content-Disposition": `inline; filename="${labelFilename(l.initials, l.ski_id ? (ski?.code ?? null) : waxed)}"`,
    },
  });
}

/** The logo in greys on white, sharp enough for a label printer; a logo that cannot be read leaves the label with the name alone. */
async function greyLogo(supabase: Awaited<ReturnType<typeof createClient>>, path: string): Promise<Uint8Array | null> {
  const { data } = await supabase.storage.from("org-logos").download(path);
  if (!data) return null;
  try {
    return await sharp(Buffer.from(await data.arrayBuffer()), { limitInputPixels: 50_000_000 })
      .rotate()
      .flatten({ background: "#ffffff" })
      .trim({ background: "#ffffff" })
      .resize(600, 600, { fit: "inside", withoutEnlargement: true })
      .greyscale()
      // The darkest part to full black: a label printer makes grey out of dots, and a navy logo came out speckled.
      .normalise()
      .png()
      .toBuffer();
  } catch {
    return null;
  }
}
