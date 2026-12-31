"use client";

import { WAXES_FOR, WAXES_FOR_LABELS, type WaxesFor } from "@/lib/profile/waxes-for";
import { startTransition, useActionState, type ReactNode } from "react";
import { panel } from "@/components/fold";
import { BackField } from "@/components/nav-trail";
import { saveSettings, type SettingsState } from "./actions";
import { BodyFields } from "@/components/body-fields";
import type { Body } from "@/lib/skiers/body";
import { mainBtn, stickyBar } from "@/components/ui";
import { useIsShop } from "@/components/shop/say";

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

const YEAR = new Date().getFullYear();

const field = "min-h-11 w-full rounded-lg border border-line bg-surface px-3 text-base";
const label = "flex flex-col gap-1 text-sm font-medium";
// A picked choice is filled with the accent, as on the rest of the redesign.
const choice =
  "flex min-h-12 items-center justify-center rounded-lg border border-line bg-surface px-2 text-sm font-semibold active:bg-tile has-[:checked]:border-accent has-[:checked]:bg-accent has-[:checked]:text-on-accent";
const heading = "text-xl font-semibold";
const cell = "flex flex-col gap-3 px-4 py-3";

export function SettingsForm({
  photo,
  venues,
  home,
  mode,
  firstName,
  lastInitial,
  me,
  years,
  seasonStart,
  settings,
  waxesFor,
  feedbackLink,
}: {
  /** The photo control, saved on pick (it is not part of this form's Save). */
  photo: ReactNode;
  venues: { id: string; name: string }[];
  home: string | null;
  mode: string;
  firstName: string | null;
  lastInitial: string | null;
  me: Body;
  years: number[];
  /** Month 1–12 the season starts in. */
  seasonStart: number;
  /** The three suggestion settings (the enhancement batch, item 5). */
  settings: { hideDiscontinued: boolean; fluoroFreeOnly: boolean; otherBrands: boolean };
  /** The welcome screen's answer; null when never asked. */
  waxesFor: WaxesFor | null;
  /** Whether "Feedback on this page" shows. */
  feedbackLink: boolean;
}) {
  const shop = useIsShop();
  const [state, action, pending] = useActionState<SettingsState, FormData>(saveSettings, {});
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        startTransition(() => action(data));
      }}
      className="flex flex-col gap-5"
    >
      {/* Save returns to the page this was opened from (the owner's request), else Account. */}
      <BackField fallback="/account" />

      {/* Not for a shop (the owner, 30 December 2026): its name is set under Edit this shop, and this one was
          shown nowhere else. Fields left out here are left alone by the save. */}
      {!shop && (
      <section aria-labelledby="you-h" className="flex flex-col gap-2">
        <h2 id="you-h" className={heading}>
          You
        </h2>
        <div className={panel}>
          {photo && <div className={cell}>{photo}</div>}
          <div className={cell}>
            {/* Shown as "Finn P." wherever the app names you; the initial tells two people with one first name apart. */}
            <div className="grid grid-cols-[minmax(0,1fr)_7rem] gap-3">
              <label className={label}>
                First name
                <input name="first_name" defaultValue={firstName ?? ""} autoComplete="given-name" maxLength={40} required className={field} />
              </label>
              <label className={label}>
                Last initial
                <input
                  name="last_initial"
                  defaultValue={lastInitial ?? ""}
                  autoComplete="family-name"
                  maxLength={1}
                  required
                  className={`${field} uppercase`}
                />
              </label>
            </div>
            <BodyFields initial={me} years={years} />
          </div>
          <fieldset className={cell}>
            {/* The welcome screen's first question (the UX plan's layout 5). */}
            <legend className="float-left text-sm font-medium">Who do you wax for?</legend>
            <div className="clear-both grid grid-cols-2 gap-2">
              {WAXES_FOR.map((v) => (
                <label key={v} className={choice}>
                  <input type="radio" name="waxes_for" value={v} defaultChecked={waxesFor === v} className="sr-only" />
                  {WAXES_FOR_LABELS[v].title}
                </label>
              ))}
            </div>
            <span className="text-sm text-muted">My own skis hides the Team tab, with its trips and organizations.</span>
          </fieldset>
        </div>
      </section>
      )}

      <section aria-labelledby="skiing-h" className="flex flex-col gap-2">
        <h2 id="skiing-h" className={heading}>
          {shop ? "History" : "Skiing"}
        </h2>
        <div className={panel}>
          {!shop && (
          <div className={cell}>
            <label className={label}>
              {/* The owner's words beside the label. */}
              <span>
                Home Venue <span className="font-normal text-muted">· Where you ski most</span>
              </span>
              <select name="home_venue_id" defaultValue={home ?? ""} className={field}>
                <option value="">None</option>
                {venues.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.name}
                  </option>
                ))}
              </select>
              <span className="font-normal text-muted">Today starts here each morning, until you pick another location.</span>
            </label>
          </div>
          )}
          <div className={cell}>
            <label className={label}>
              Ski season starts in
              <select name="season_start_month" defaultValue={String(seasonStart)} className={field}>
                {MONTHS.map((m, i) => (
                  <option key={m} value={i + 1}>
                    {m}
                  </option>
                ))}
              </select>
              <span className="font-normal text-muted">
                A season always runs for 12 months from this month, for example {MONTHS[seasonStart - 1]} {YEAR} to{" "}
                {MONTHS[(seasonStart + 10) % 12]} {seasonStart === 1 ? YEAR : YEAR + 1}. History&apos;s &ldquo;This season&rdquo; uses it.
              </span>
            </label>
          </div>
          {!shop && (
          <fieldset className={cell}>
            <legend className="float-left text-sm font-medium">Plans start as</legend>
            <div className="clear-both grid grid-cols-2 gap-2">
              {[
                ["recreational", "Recreational"],
                ["race", "Race"],
              ].map(([v, l]) => (
                <label key={v} className={choice}>
                  <input type="radio" name="default_mode" value={v} defaultChecked={mode === v} className="sr-only" />
                  {l}
                </label>
              ))}
            </div>
          </fieldset>
          )}
        </div>
      </section>

      <section aria-labelledby="suggest-h" className="flex flex-col gap-2">
        <h2 id="suggest-h" className={heading}>
          Suggestions
        </h2>
        <div className={panel}>
          {(
            [
              ["hide_discontinued", settings.hideDiscontinued, "Hide discontinued waxes", "Waxes you marked Discontinued are not suggested."],
              ["fluoro_free_only", settings.fluoroFreeOnly, "Fluoro-free only", shop ? "No fluoro wax is suggested." : "No fluoro wax is suggested, in any plan, as in a race plan."],
              [
                "other_brands",
                settings.otherBrands,
                "Suggest waxes from brands I don't own",
                "Off, waxes to buy come only from brands already in your wax box.",
              ],
            ] as const
          )
            // Waxes to buy are only in plans, which a shop never makes. Its save leaves the setting alone.
            .filter(([name]) => !(shop && name === "other_brands"))
            .map(([name, on, title, note]) => (
            <Switch key={name} name={name} on={on} title={title} note={note} />
          ))}
        </div>
        <p className="text-sm text-muted">These change what the app suggests, never your wax box.</p>
      </section>

      <section aria-labelledby="feedback-h" className="flex flex-col gap-2">
        <h2 id="feedback-h" className={heading}>
          Feedback
        </h2>
        <div className={panel}>
          <Switch name="feedback_link" on={feedbackLink} title="Show the feedback link" note="Feedback on this page, at the foot of every page." />
        </div>
      </section>

      {state.error && (
        <p role="alert" className="text-sm text-danger">
          {state.error}
        </p>
      )}
      {state.saved && (
        <p role="status" className="text-sm text-link">
          Saved.
        </p>
      )}
      {/* Stays above the tab bar while the form scrolls. */}
      <div className={stickyBar}>
        <button
          type="submit"
          disabled={pending}
          className={mainBtn}
        >
          {pending ? "Saving…" : "Save"}
        </button>
      </div>
    </form>
  );
}

/** A switch drawn over a real checkbox, so the form sends it as any tick box. */
function Switch({ name, on, title, note }: { name: string; on: boolean; title: string; note: string }) {
  return (
    <label className="flex min-h-16 cursor-pointer items-center gap-3 px-4 py-3 active:bg-tile">
      <span className="min-w-0 flex-1">
        <span className="block font-semibold">{title}</span>
        <span className="block text-sm text-muted">{note}</span>
      </span>
      <input type="checkbox" role="switch" name={name} defaultChecked={on} className="peer sr-only" />
      <span
        aria-hidden
        className="relative h-7 w-12 shrink-0 rounded-full bg-line transition-colors after:absolute after:top-[3px] after:left-[3px] after:size-[22px] after:rounded-full after:bg-surface after:shadow after:transition-all peer-checked:bg-accent peer-checked:after:left-[23px] peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-accent"
      />
    </label>
  );
}
