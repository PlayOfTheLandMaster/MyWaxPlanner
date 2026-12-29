import { Suspense } from "react";
import type { Metadata } from "next";
import { BackLink } from "@/components/nav-trail";
import { createClient } from "@/lib/supabase/server";
import { currentUser } from "@/lib/auth/current-user";
import { loadVenues } from "@/lib/venues/load";
import { loadSkierContext } from "@/lib/skiers/current";
import { SkierPhoto } from "@/components/skier-photo";
import { readSettings } from "@/lib/recommend/settings";
import { readWaxesFor } from "@/lib/profile/waxes-for";
import { feedbackLinkOn } from "@/lib/app-feedback/link";
import { seasonStart } from "@/lib/history/filters";
import { birthYears } from "@/lib/skiers/body";
import { SettingsForm } from "../settings-form";
import { pageMain } from "@/components/ui";
import { loadShop } from "@/lib/shop/load";

export const metadata: Metadata = { title: "Your Preferences · My Wax Planner" };

/**
 * Your Preferences, a screen of its own under Account (the owner's chosen
 * drawing, 10 December 2026): it was a long card in the middle of Account.
 */
export default function PreferencesPage() {
  return (
    <main className={pageMain}>
      <div>
        <BackLink fallback="/account" />
        <h1 className="text-2xl font-bold">Your Preferences</h1>
      </div>
      <Suspense fallback={<p className="text-muted">Loading…</p>}>
        <Preferences />
      </Suspense>
    </main>
  );
}

async function Preferences() {
  const supabase = await createClient();
  const [user, shop, venues, who, profile] = await Promise.all([
    currentUser(),
    loadShop(),
    loadVenues(supabase),
    loadSkierContext(),
    supabase
      .from("profiles")
      .select(
        "home_venue_id, default_mode, season_start_month, hide_discontinued, fluoro_free_only, other_brands, first_name, last_initial, birth_year, birth_month, weight_kg, waxes_for, feedback_link",
      )
      .maybeSingle(),
  ]);
  return (
    <SettingsForm
      // Your own photo, shown with your name wherever you pick whose skis (a shop shows its logo there instead). Saved on pick, outside the form.
      photo={user && !shop ? <SkierPhoto who="me" userId={user.id} name={who.me} url={who.mePhoto} /> : null}
      venues={venues.map((v) => ({ id: v.id, name: v.name }))}
      home={(profile.data?.home_venue_id as string | null) ?? null}
      mode={(profile.data?.default_mode as string) ?? "recreational"}
      firstName={(profile.data?.first_name as string | null) ?? null}
      lastInitial={(profile.data?.last_initial as string | null) ?? null}
      me={{
        birth_year: (profile.data?.birth_year as number | null) ?? null,
        birth_month: (profile.data?.birth_month as number | null) ?? null,
        weight_kg: profile.data?.weight_kg == null ? null : Number(profile.data.weight_kg),
      }}
      years={birthYears()}
      seasonStart={seasonStart(profile.data?.season_start_month)}
      settings={readSettings(profile.data)}
      waxesFor={readWaxesFor(profile.data?.waxes_for)}
      feedbackLink={feedbackLinkOn(profile.data?.feedback_link)}
    />
  );
}
