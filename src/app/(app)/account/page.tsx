import { CopyLink } from "./copy-link";
import { SubmitButton } from "@/components/submit-button";
import { Suspense } from "react";
import Link from "next/link";
import { displayName } from "@/lib/profile/name";
import { BackLink } from "@/components/nav-trail";
import type { Metadata } from "next";
import { SetupNext } from "@/components/setup-next";
import { createClient } from "@/lib/supabase/server";
import { currentUser } from "@/lib/auth/current-user";
import { loadSkierContext } from "@/lib/skiers/current";
import { SkierAvatar } from "@/components/skier-avatar";
import { panel } from "@/components/fold";
import { signOut } from "../../login/actions";
import { SkierForm } from "./skier-form";
import { addSkier } from "./skier-actions";
import { setWaxingStyle } from "./actions";
import { removeInvite } from "./invite-actions";
import { InviteForm } from "./invite-form";
import { ConfirmDelete } from "@/components/confirm-delete";
import { STYLE_LABELS, WAXING_STYLES, readStyle } from "@/lib/profile/style";
import { birthYears, describeBody, type Body } from "@/lib/skiers/body";
import { loadMemberships, loadOrganizations } from "@/lib/organizations/load";
import { describeMembership } from "@/lib/organizations/vocab";

export const metadata: Metadata = { title: "Account · My Wax Planner" };



export default function AccountPage({ searchParams }: PageProps<"/account">) {
  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-5 px-4 py-6">
      <div>
        <BackLink fallback="/" />
        <h1 className="text-2xl font-bold">Account</h1>
      </div>
      <Suspense fallback={<p className="text-muted">Loading…</p>}>
        <Account searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function Account({ searchParams }: { searchParams: PageProps<"/account">["searchParams"] }) {
  const q = await searchParams;
  const start = q.start;
  const supabase = await createClient();
  const [user, who, profile, skis, orgs, memberships] = await Promise.all([
    currentUser(),
    // The skiers with their photos signed, and the account holder's photo.
    loadSkierContext(),
    supabase.from("profiles").select("waxing_style, first_name, last_initial, birth_year, birth_month, weight_kg").maybeSingle(),
    supabase.from("skis").select("skier_id"),
    loadOrganizations(supabase),
    loadMemberships(supabase),
  ]);
  // The organization filter (the owner's request): only its skiers, with their role and group.
  const activeOrgs = orgs.filter((o) => !o.archived_at);
  const org = typeof q.org === "string" ? activeOrgs.find((o) => o.id === q.org) : undefined;
  const memberOf = (skierId: string) => memberships.find((m) => m.skier_id === skierId && m.organization_id === org?.id);
  const skiers = org ? who.skiers.filter((k) => memberOf(k.id)) : who.skiers;
  const pairs = (id: string | null) => (skis.data ?? []).filter((k) => k.skier_id === id).length;
  const plural = (n: number) => `${n} ${n === 1 ? "pair" : "pairs"}`;
  const me: Body = {
    birth_year: (profile.data?.birth_year as number | null) ?? null,
    birth_month: (profile.data?.birth_month as number | null) ?? null,
    weight_kg: profile.data?.weight_kg == null ? null : Number(profile.data.weight_kg),
  };
  const years = birthYears();

  return (
    <>
      {/* Account holds two checklist steps; the link that opened it says which. */}
      <SetupNext step={start === "style" ? "style" : "skiers"} searchParams={searchParams} />

      {/* You first (the owner's chosen drawing, 10 December 2026): photo, name, email, and the way to your details. */}
      <section aria-label="You" className="flex items-center gap-4 rounded-2xl border border-line bg-surface px-4 py-3">
        <SkierAvatar name="" photo={who.mePhoto} size="md" />
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="font-display truncate text-xl font-semibold">
            {displayName(profile.data?.first_name as string | null, profile.data?.last_initial as string | null)}
          </span>
          <span className="truncate text-sm text-muted">{user?.email}</span>
          <Link href="/account/preferences" className="inline-flex min-h-11 items-center self-start text-sm font-semibold text-link">
            Edit your details
          </Link>
        </span>
      </section>

      <section aria-labelledby="style" className="flex flex-col gap-2">
        <h2 id="style" className="scroll-mt-4 text-xl font-semibold">
          How you wax
        </h2>
        <div className="flex flex-col gap-2 rounded-2xl border border-line bg-surface p-3">
          {WAXING_STYLES.map((s) => {
            const on = (readStyle(profile.data?.waxing_style) ?? null) === s;
            return (
              <form key={s} action={setWaxingStyle.bind(null, s)}>
                <SubmitButton
                  pendingNote="Saving…"
                  aria-pressed={on}
                  className={`flex min-h-14 w-full flex-col items-start rounded-lg border px-4 py-2 text-left disabled:opacity-60 aria-busy:opacity-100 ${on ? "border-accent bg-accent text-on-accent" : "border-line bg-surface active:bg-tile"}`}
                >
                  <span className="font-semibold">{STYLE_LABELS[s].title}</span>
                  <span className={`text-sm ${on ? "text-on-accent" : "text-muted"}`}>{STYLE_LABELS[s].detail}</span>
                </SubmitButton>
              </form>
            );
          })}
        </div>
        <p className="text-sm text-muted">Change it any time. It decides what Today&apos;s main button does.</p>
      </section>

      <section aria-labelledby="skiers" className="flex flex-col gap-2">
        <div className="flex items-baseline justify-between gap-3">
          <h2 id="skiers" className="scroll-mt-4 text-xl font-semibold">
            Skiers
          </h2>
          <span className="text-sm text-muted">People whose skis you wax</span>
        </div>
        {activeOrgs.length > 0 && (
          <nav aria-label="Organization" className="flex gap-2 overflow-x-auto pb-1">
            {[{ id: "", name: "Everyone" }, ...activeOrgs].map((o) => {
              const on = (org?.id ?? "") === o.id;
              return (
                <Link
                  key={o.id || "all"}
                  href={o.id ? `/account?org=${o.id}#skiers` : "/account#skiers"}
                  aria-current={on ? "true" : undefined}
                  className={`inline-flex min-h-11 shrink-0 items-center rounded-lg border px-4 text-sm font-semibold ${on ? "border-accent bg-accent text-on-accent" : "border-line bg-surface active:bg-tile"}`}
                >
                  {o.name}
                </Link>
              );
            })}
          </nav>
        )}
        <ul className={panel}>
          {!org && (
          <SkierRow
            href="/account/preferences"
            skisHref="/wax-box/skis?skier=me"
            photo={who.mePhoto}
            name={`${displayName(profile.data?.first_name as string | null, profile.data?.last_initial as string | null)} (you)`}
            line={[plural(pairs(null)), describeBody(me)].filter(Boolean).join(" · ")}
          />
          )}
          {skiers.map((k) => (
            <SkierRow
              key={k.id}
              href={`/account/skiers/${k.id}`}
              skisHref={`/wax-box/skis?skier=${k.id}`}
              photo={k.photo_url ?? null}
              name={k.name}
              line={(org ? [describeMembership(memberOf(k.id)!), plural(pairs(k.id))] : [plural(pairs(k.id)), describeBody(k), k.notes])
                .filter(Boolean)
                .join(" · ")}
            />
          ))}
          {org && skiers.length === 0 && <li className="px-4 py-3 text-sm text-muted">Nobody in {org.name} yet.</li>}
          {org && (
            <li>
              <Link href={`/account/organizations/${org.id}`} className="flex min-h-14 items-center px-4 font-semibold text-link active:bg-tile">
                Open {org.name}
              </Link>
            </li>
          )}
          {/* Opened already when the getting-started checklist sent you here. */}
          {!org && (
          <li>
            <details open={start === "skiers" && skiers.length === 0} className="group">
              <summary className="flex min-h-14 cursor-pointer list-none items-center px-4 font-semibold text-link before:hidden active:bg-tile">
                + Add a skier
              </summary>
              <div className="px-4 pb-4">
                <SkierForm save={addSkier} submitLabel="Add skier" years={years} />
              </div>
            </details>
          </li>
          )}
        </ul>
        <p className="text-sm text-muted">
          Your athletes or your kids. When you add skis, choose whose they are. Your wax box and tools are shared across them.
        </p>
      </section>

      <section aria-labelledby="settings-h" className="flex flex-col gap-2">
        <h2 id="settings-h" className="text-xl font-semibold">
          Settings
        </h2>
        <div className={panel}>
          <Row href="/account/preferences" title="Your Preferences" detail="Your details, home venue, season, suggestions" />
          <Row
            href="/account/organizations"
            title="Organizations"
            detail={activeOrgs.length > 0 ? `${activeOrgs.length} · clubs, teams and shops` : "Clubs, teams and shops your skiers are in"}
          />
          <Row href="/venues" title="Venues" detail="Where you ski, and venues you hid" />
          <Row href="/account/password" title="Change password" />
          <WaxDetailsLink />
        </div>
      </section>

      <Invitations />

      {/* The owner's request: the app's tech stack and security summary, at the
          foot of Account. Files in public/docs, behind sign-in like every page
          (proxy.ts). public/ is not fingerprinted, so a new edition gets a new
          filename; their sources are docs-src/. */}
      <section aria-labelledby="about-app" className="flex flex-col gap-2">
        <h2 id="about-app" className="text-xl font-semibold">
          About this app
        </h2>
        <div className={panel}>
          <Row href="/learn/how-to" title="How to use My Wax Planner" />
          <Row href="/docs/tech-stack-2026-12.pdf" title="Tech stack (PDF)" file />
          <Row href="/docs/security-summary-2026-12-10b.pdf" title="Security summary (PDF)" file />
        </div>
      </section>

      <form action={signOut}>
        <SubmitButton
          pendingLabel="Signing out…"
          className="min-h-13 w-full rounded-xl border border-line bg-surface px-4 font-semibold text-danger active:bg-tile disabled:opacity-60"
        >
          Sign out
        </SubmitButton>
      </form>
    </>
  );
}

const rowClass = "flex min-h-14 items-center gap-3 px-4 py-2 active:bg-tile";

/** One row of a panel: a title, an optional line under it, and an arrow. A PDF opens in a new tab, as a file, not a page of the app. */
function Row({ href, title, detail, file }: { href: string; title: string; detail?: string; file?: boolean }) {
  const inner = (
    <>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="font-semibold">{title}</span>
        {detail && <span className="truncate text-sm text-muted">{detail}</span>}
      </span>
      <span aria-hidden className="text-xl text-muted">
        ›
      </span>
    </>
  );
  return file ? (
    <a href={href} target="_blank" rel="noopener" className={rowClass}>
      {inner}
    </a>
  ) : (
    <Link href={href} className={rowClass}>
      {inner}
    </Link>
  );
}

/** A skier's row: the photo and name open their details; Skis opens their pairs in the Wax box. */
function SkierRow({ href, skisHref, photo, name, line }: { href: string; skisHref: string; photo: string | null; name: string; line: string }) {
  return (
    <li className="flex items-center gap-2 pr-2">
      <Link href={href} className={`${rowClass} min-w-0 flex-1 pr-0`}>
        <SkierAvatar name="" photo={photo} size="sm" />
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="truncate font-semibold">{name}</span>
          {line && <span className="truncate text-sm text-muted">{line}</span>}
        </span>
      </Link>
      <Link href={skisHref} className="inline-flex min-h-11 shrink-0 items-center px-2 text-sm text-link underline">
        Skis
      </Link>
      <Link href={href} aria-hidden tabIndex={-1} className="inline-flex min-h-11 items-center px-1 text-xl text-muted">
        ›
      </Link>
    </li>
  );
}

/** Admins only: the wax spreadsheet, for filling in iron, snow types, humidity and fluoro. */
async function WaxDetailsLink() {
  const supabase = await createClient();
  const { data: admin } = await supabase.from("app_admins").select("user_id").maybeSingle();
  if (!admin) return null;
  return (
    <Row href="/account/waxes" title="Wax details" detail="Admin · the shared waxes, as a spreadsheet" />
  );
}

/**
 * Admins only: who may create an account. Sign-up is by invitation, enforced
 * by the database, so an address has to be on this list before its owner can
 * sign up. Nothing shows for anyone else: the list is not theirs to read.
 */
async function Invitations() {
  const supabase = await createClient();
  const { data: admin } = await supabase.from("app_admins").select("user_id").maybeSingle();
  if (!admin) return null;
  const { data, error } = await supabase.from("signup_invites").select("email, note, created_at, used_at").order("created_at", { ascending: false });
  // A failed read would show an empty list and an open "Invite someone", as if nobody had been invited.
  if (error) {
    return (
      <section className="rounded-2xl border border-line bg-surface p-4" aria-labelledby="invites">
        <h2 id="invites" className="font-display text-lg font-semibold">
          Invitations
        </h2>
        <p role="alert" className="text-sm text-danger">
          The invitation list could not be loaded. Reload the page to try again.
        </p>
      </section>
    );
  }
  const invites = (data ?? []) as { email: string; note: string | null; created_at: string; used_at: string | null }[];
  const waiting = invites.filter((i) => !i.used_at).length;
  return (
    <details className="group rounded-2xl border border-line bg-surface" aria-labelledby="invites">
      <summary className="flex min-h-16 cursor-pointer items-center px-4 py-2 active:bg-tile">
        <span className="flex min-w-0 flex-1 flex-col">
          <span id="invites" className="font-display text-lg font-semibold">
            Invitations
          </span>
          <span className="truncate text-sm text-muted">
            Admin · {invites.length} {invites.length === 1 ? "address" : "addresses"}
            {waiting > 0 ? `, ${waiting} not joined yet` : ""}
          </span>
        </span>
      </summary>
      <div className="flex flex-col gap-2 px-4 pb-4">
      <p className="text-sm text-muted">
        Only these email addresses can create an account. Add someone, then send them this link; they tap Create an account and
        use the address you added. Existing accounts are not affected.
      </p>
      <CopyLink />
      {invites.length > 0 && (
        <ul className="my-3 flex flex-col divide-y divide-line">
          {invites.map((i) => (
            <li key={i.email} className="flex min-h-11 items-center justify-between gap-3 py-1">
              <span className="min-w-0">
                <span className="block truncate font-medium">{i.email}</span>
                <span className="block truncate text-sm text-muted">
                  {[i.used_at ? "Joined" : "Not joined yet", i.note].filter(Boolean).join(" · ")}
                </span>
              </span>
              {!i.used_at && <ConfirmDelete action={removeInvite.bind(null, i.email)} label={i.email} />}
            </li>
          ))}
        </ul>
      )}
      <details open={invites.length === 0}>
        <summary className="flex min-h-11 cursor-pointer items-center font-medium">Invite someone</summary>
        <div className="pt-2">
          <InviteForm />
        </div>
      </details>
      </div>
    </details>
  );
}
