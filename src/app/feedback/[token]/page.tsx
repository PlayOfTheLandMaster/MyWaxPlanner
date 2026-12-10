import { Suspense } from "react";
import type { Metadata } from "next";
import { createPublicClient } from "@/lib/supabase/server";
import { supabaseUrl } from "@/lib/supabase/env";
import { readerTimeZone } from "@/lib/reader-zone";
import { isToken } from "@/lib/feedback/links";
import { logoUrl } from "@/lib/organizations/logo";
import { Closed, FeedbackForm, StopAsking } from "./form";

// A skier's feedback page, opened from a link with no sign-in (Part 3 of the
// owner's spec). Outside the (app) group on purpose, and in isPublicPath. It
// shows only what feedback_view() returns: the first name, the day, where,
// the event and the organization's name and logo. Nothing else of the
// account, the skier or the wax is ever on this page.
export const metadata: Metadata = { title: "How did it go? · My Wax Planner", robots: { index: false, follow: false } };

type View = {
  status: "open" | "used" | "expired" | "missing";
  first_name: string | null;
  occurred_at: string | null;
  venue: string | null;
  event: string | null;
  org_name: string | null;
  logo_path: string | null;
  has_grip: boolean;
  consent: boolean;
};

export default function FeedbackPage({ params }: PageProps<"/feedback/[token]">) {
  return (
    // One solid card: no text sits on the background photo (the app's rule).
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col px-4 py-6">
      <div className="flex flex-col gap-5 rounded-2xl border border-line bg-surface p-4">
        <Suspense fallback={<p className="text-muted">Loading…</p>}>
          <Feedback params={params} />
        </Suspense>
        <footer className="border-t border-line pt-3 text-center text-sm text-muted">Powered by My Wax Planner</footer>
      </div>
    </main>
  );
}

async function Feedback({ params }: { params: PageProps<"/feedback/[token]">["params"] }) {
  const { token } = await params;
  if (!isToken(token)) return <Closed status="missing" />;
  const { data, error } = await createPublicClient().rpc("feedback_view", { p_token: token });
  if (error) throw new Error("Could not open this feedback link. Try again in a moment.");
  const v = ((data ?? []) as View[])[0];
  if (!v || v.status === "missing") return <Closed status="missing" />;

  const tz = await readerTimeZone();
  const day = v.occurred_at
    ? new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long", timeZone: tz }).format(new Date(v.occurred_at))
    : null;
  const logo = logoUrl(supabaseUrl(), v.logo_path);
  const firstName = v.first_name ?? "there";

  return (
    <>
      {(logo || v.org_name) && (
        <div className="flex items-center gap-3">
          {logo && (
            // eslint-disable-next-line @next/next/no-img-element -- the organization's public logo
            <img src={logo} alt="" className="max-h-16 max-w-[40%] rounded-lg border border-line bg-white object-contain p-1" />
          )}
          {v.org_name && <p className="min-w-0 font-semibold">{v.org_name}</p>}
        </div>
      )}
      <div>
        <h1 className="text-3xl font-bold">Hi {firstName}, how did your skis go?</h1>
        <p className="mt-1 text-muted">{[day, v.event, v.venue].filter(Boolean).join(" · ")}</p>
      </div>
      {v.status === "open" ? <FeedbackForm token={token} hasGrip={v.has_grip} firstName={firstName} /> : <Closed status={v.status} />}
      <div className="text-center">
        <StopAsking token={token} stopped={!v.consent} />
      </div>
    </>
  );
}
