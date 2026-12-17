import { Suspense } from "react";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { currentUser } from "@/lib/auth/current-user";
import { readWaxesFor, WAXES_FOR, WAXES_FOR_LABELS } from "@/lib/profile/waxes-for";
import { readStyle, STYLE_LABELS, WAXING_STYLES } from "@/lib/profile/style";
import { SubmitButton } from "@/components/submit-button";
import { mainBtn, pageMain } from "@/components/ui";
import { saveWelcome } from "./actions";

export const metadata: Metadata = { title: "Welcome · My Wax Planner" };

// The first screen after confirming the email, before Today (the UX plan's
// layout 5). Outside the (app) group on purpose: no tab bar to wander off by
// before the two answers that shape it. Both can be changed later on Your
// Preferences (who) and Account (how you wax).

const card =
  "flex min-h-20 cursor-pointer flex-col justify-center gap-1 rounded-2xl border-2 border-line bg-surface px-4 py-3 active:bg-tile has-[:checked]:border-accent has-[:checked]:bg-tile";
const ERRORS: Record<string, string> = {
  who: "Choose who you wax for, then Continue.",
  save: "Not saved. Check your connection and tap Continue again.",
};

export default function WelcomePage({ searchParams }: PageProps<"/welcome">) {
  return (
    <main className={pageMain}>
      <Suspense fallback={<p className="text-muted">Loading…</p>}>
        <Welcome searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function Welcome({ searchParams }: { searchParams: PageProps<"/welcome">["searchParams"] }) {
  if (!(await currentUser())) redirect("/login");
  const [q, { data }] = await Promise.all([searchParams, (await createClient()).from("profiles").select("waxes_for, waxing_style").maybeSingle()]);
  const who = readWaxesFor(data?.waxes_for);
  const style = readStyle(data?.waxing_style);
  const error = typeof q.error === "string" ? ERRORS[q.error] : undefined;
  return (
    <form action={saveWelcome} noValidate className="flex flex-1 flex-col gap-6">
      <div>
        <h1 className="text-3xl font-bold">Welcome to My Wax Planner</h1>
        <p className="mt-1 text-muted">It suggests waxes for today&apos;s snow from the waxes you own, and keeps a record of what worked.</p>
      </div>

      <fieldset className="flex flex-col gap-3">
        <legend className="mb-3 text-xl font-semibold">Who do you wax for?</legend>
        {WAXES_FOR.map((v) => (
          <label key={v} className={card}>
            <input type="radio" name="waxes_for" value={v} defaultChecked={who === v} className="sr-only" />
            <span className="text-lg font-semibold">{WAXES_FOR_LABELS[v].title}</span>
            <span className="text-sm text-muted">{WAXES_FOR_LABELS[v].detail}</span>
          </label>
        ))}
      </fieldset>

      <fieldset className="flex flex-col gap-3">
        <legend className="mb-3 text-xl font-semibold">How much help do you want?</legend>
        {WAXING_STYLES.map((v) => (
          <label key={v} className={card}>
            <input type="radio" name="waxing_style" value={v} defaultChecked={style === v} className="sr-only" />
            <span className="text-lg font-semibold">{v === "guided" ? "Guide me step by step" : STYLE_LABELS[v].title}</span>
            <span className="text-sm text-muted">{STYLE_LABELS[v].detail}</span>
          </label>
        ))}
      </fieldset>

      <p className="text-sm text-muted">You can change both later, on Account and Your Preferences.</p>

      {/* No tab bar on this screen, so the bar sits at the very foot. */}
      <div className="sticky bottom-0 z-[5] -mx-4 mt-auto flex flex-col gap-2 border-t border-line bg-page px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))]">
        {error && (
          <p role="alert" className="text-sm text-danger">
            {error}
          </p>
        )}
        <SubmitButton pendingLabel="Saving…" className={mainBtn}>
          Continue
        </SubmitButton>
      </div>
    </form>
  );
}
