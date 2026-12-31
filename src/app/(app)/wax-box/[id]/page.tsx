import { Suspense } from "react";
import { SubmitButton } from "@/components/submit-button";
import Link from "next/link";
import { BackLink } from "@/components/nav-trail";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { currentUser } from "@/lib/auth/current-user";
import {
  AMOUNT_LABELS,
  CATEGORY_LABELS,
  FLUORO_LABELS,
  FORM_LABELS,
  HUMIDITY_LABELS,
  LAYER_ROLE_LABELS,
  SNOW_TYPE_LABELS,
  formatRange,
} from "@/lib/catalogue/labels";
import type { HumidityBand, LayerRole, ProductForm, SnowType } from "@/lib/catalogue/vocab";
import { cataloguePhotoUrls, loadBoxRow, waxPhotoUrls } from "@/lib/wax-box/load";
import { isAdmin } from "@/lib/learn/load";
import { WaxPhoto } from "./wax-photo";
import { CataloguePhoto } from "./catalogue-photo";
import { rangeText } from "@/lib/wax-box/describe";
import { clearSnowRange, removeFromBox, saveIronTemp, saveNotes, saveSnowRange, setAmount, setDiscontinued, toggleWaxBox } from "../actions";
import { loadShop } from "@/lib/shop/load";
import { loadWaxBoxes } from "@/lib/wax-box/boxes";
import { panel } from "@/components/fold";
import { NotesForm } from "./notes-form";
import { SnowRangeForm } from "./snow-range-form";
import { IronTempForm } from "./iron-temp-form";
import { isIroned } from "@/lib/catalogue/ironed";
import { MakerSteps } from "@/components/maker-steps";
import { ALL_SNOW_LABEL, allSnow } from "@/lib/catalogue/all-snow";
import { pageMain } from "@/components/ui";

export const metadata: Metadata = { title: "Wax · My Wax Planner" };

export default function WaxPage({ params }: PageProps<"/wax-box/[id]">) {
  return (
    <main className={pageMain}>
      <BackLink fallback="/wax-box" className="inline-flex min-h-11 items-center self-start text-sm text-link underline" />
      <Suspense fallback={<p className="text-muted">Loading…</p>}>
        <Wax params={params} />
      </Suspense>
    </main>
  );
}

async function Wax({ params }: { params: PageProps<"/wax-box/[id]">["params"] }) {
  const { id } = await params;
  const supabase = await createClient();
  const [row, user] = await Promise.all([loadBoxRow(supabase, id), currentUser()]);
  if (!row || !user) notFound();
  const [photoUrls, sharedUrls, admin, boxes] = await Promise.all([
    waxPhotoUrls(supabase, [row.photo_path]),
    cataloguePhotoUrls(supabase, [row.product.photo_path]),
    isAdmin(supabase),
    loadShop().then((shop) => (shop ? [] : loadWaxBoxes(supabase))),
  ]);
  const photoUrl = row.photo_path ? (photoUrls.get(row.photo_path) ?? null) : null;
  const sharedUrl = row.product.photo_path ? (sharedUrls.get(row.product.photo_path) ?? null) : null;

  const p = row.product;
  const own = p.created_by === user?.id;
  const printed = formatRange(p.published_temp_min_c, p.published_temp_max_c);

  const details: [string, string | null][] = [
    ["Type", CATEGORY_LABELS[p.category]],
    ["Form", p.form ? FORM_LABELS[p.form as ProductForm] : null],
    // The printed range is named air or snow in this one line, so it is not repeated as "As printed".
    ["Temperature range", rangeText(p)],
    ["Snow types", allSnow(p.snow_types) ? ALL_SNOW_LABEL : p.snow_types.map((s) => SNOW_TYPE_LABELS[s as SnowType]).join(", ") || null],
    ["Snow humidity", p.humidity_bands.map((h) => HUMIDITY_LABELS[h as HumidityBand]).join(", ") || null],
    ["Used as", p.layer_roles.map((r) => LAYER_ROLE_LABELS[r as LayerRole]).join(", ") || null],
    ["Fluoro", FLUORO_LABELS[p.fluoro_status]],
    [p.iron_is_yours ? "Iron temperature (yours)" : "Iron temperature", p.iron_temp_c !== null ? `${p.iron_temp_c} °C` : null],
  ];

  return (
    <>
      <div>
        <h1 className="text-2xl font-bold">
          {p.brand.name} {p.name}
        </h1>
        {!own && <p className="mt-1 text-sm text-muted">From the shared catalogue</p>}
      </div>

      <WaxPhoto boxId={row.id} userId={user.id} url={photoUrl} sharedUrl={sharedUrl} name={`${p.brand.name} ${p.name}`} />
      {/* A shared wax's picture for everyone: the admin's own photo, never the maker's. */}
      {admin && p.created_by === null && <CataloguePhoto productId={p.id} url={sharedUrl} name={`${p.brand.name} ${p.name}`} />}

      <form action={setAmount.bind(null, row.id)} className="flex flex-col gap-2">
        <p className="text-sm font-medium" id="amount-label">
          How much is left?
        </p>
        <div role="group" aria-labelledby="amount-label" className="grid grid-cols-4 gap-2">
          {(Object.keys(AMOUNT_LABELS) as (keyof typeof AMOUNT_LABELS)[]).map((a) => (
            <SubmitButton
              key={a}
              name="amount_left"
              value={a}
              pendingLabel="Saving…"
              aria-pressed={row.amount_left === a}
              className={`min-h-11 rounded-lg border text-sm active:bg-tile disabled:opacity-60 aria-busy:opacity-100 ${
                row.amount_left === a ? "border-accent bg-tile font-semibold" : "border-line bg-surface"
              }`}
            >
              {AMOUNT_LABELS[a]}
            </SubmitButton>
          ))}
        </div>
      </form>

      {/* Unticked when added; a tap flips it. The wax is still suggested while there is some left. */}
      <form action={setDiscontinued.bind(null, row.id)}>
        <input type="hidden" name="discontinued" value={row.discontinued ? "0" : "1"} />
        <SubmitButton
          pendingNote="Saving…"
          aria-pressed={row.discontinued}
          className="flex min-h-11 w-full items-center gap-3 rounded-lg border border-line bg-surface px-3 py-2 text-left active:bg-tile"
        >
          <span
            aria-hidden
            className={`flex size-5 shrink-0 items-center justify-center rounded border text-xs ${
              row.discontinued ? "border-accent bg-accent text-on-accent" : "border-muted"
            }`}
          >
            {row.discontinued ? "✓" : ""}
          </span>
          <span>
            <span className="block font-medium">Discontinued</span>
            <span className="block text-sm text-muted">No longer sold: taken off the market, reformulated or renamed.</span>
          </span>
        </SubmitButton>
      </form>

      {/* Named boxes (item 4): shown only once the skier has one. A tick puts the
          wax in that box; the plan's Wax box pull-down then suggests from it. */}
      {boxes.length > 0 && (
        <section className="flex flex-col gap-2">
          <h2>In boxes</h2>
          <ul className={panel}>
            {boxes.map((b) => {
              const isIn = b.items.includes(row.id);
              return (
                <li key={b.id}>
                  <form action={toggleWaxBox.bind(null, row.id, b.id)}>
                    <input type="hidden" name="in" value={isIn ? "0" : "1"} />
                    <SubmitButton
                      pendingNote="Saving…"
                      aria-pressed={isIn}
                      className="flex min-h-11 w-full items-center gap-3 px-3 py-2 text-left active:bg-tile"
                    >
                      <span
                        aria-hidden
                        className={`flex size-5 shrink-0 items-center justify-center rounded border text-xs ${
                          isIn ? "border-accent bg-accent text-on-accent" : "border-muted"
                        }`}
                      >
                        {isIn ? "✓" : ""}
                      </span>
                      <span className="font-medium">{b.name}</span>
                    </SubmitButton>
                  </form>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <dl className="divide-y divide-line rounded-xl border border-line bg-surface">
        {details
          .filter(([, value]) => value)
          .map(([label, value]) => (
            <div key={label} className="flex flex-col gap-0.5 px-3 py-2">
              <dt className="text-xs text-muted">{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
      </dl>

      {/* The maker's own way to put it on, where the catalogue has it (shared waxes only). */}
      {p.maker_steps && (
        <section className="flex flex-col rounded-xl border border-line bg-surface px-3 py-1">
          <MakerSteps steps={p.maker_steps} open />
        </section>
      )}

      {/* A shared wax can't be edited, so the skier keeps their own snow range
          for it; a wax they typed in has its snow range on its Edit form. */}
      {!own && (
        <SnowRangeForm
          printed={printed}
          yours={
            p.snow_range_is_yours
              ? { temp_min_c: p.temp_min_c, temp_max_c: p.temp_max_c, old_temp_min_c: p.old_temp_min_c, old_temp_max_c: p.old_temp_max_c }
              : null
          }
          save={saveSnowRange.bind(null, p.id)}
          clear={clearSnowRange.bind(null, p.id)}
        />
      )}

      {/* The maker's figure comes first; this fills a gap in the shared catalogue. */}
      {!own && (p.iron_temp_c === null || p.iron_is_yours) && isIroned(p.category, p.form) && (
        <IronTempForm yours={p.iron_is_yours ? p.iron_temp_c : null} save={saveIronTemp.bind(null, p.id)} />
      )}

      <NotesForm initial={row.notes} save={saveNotes.bind(null, row.id)} />

      <div className="flex flex-col gap-3 border-t border-line pt-4">
        {own && (
          <Link
            href={`/wax-box/${row.id}/edit`}
            className="inline-flex min-h-11 items-center justify-center rounded-lg border border-line px-4 active:bg-tile"
          >
            Edit this wax
          </Link>
        )}
        {/* A two-step remove that needs no JavaScript: open, then confirm. */}
        <details className="rounded-lg border border-line">
          <summary className="flex min-h-11 cursor-pointer items-center px-4 text-danger">
            Remove from wax box
          </summary>
          <form action={removeFromBox.bind(null, row.id)} className="flex flex-col gap-2 p-3 pt-0">
            <p className="text-sm text-muted">
              {own
                ? "It stays saved, so you can find it again under Add a wax, in the list's search."
                : "You can add it back from Add a wax at any time."}
            </p>
            <SubmitButton
              pendingLabel="Removing…"
              className="min-h-11 rounded-lg bg-danger px-4 font-semibold text-on-accent active:opacity-70 disabled:opacity-60"
            >
              Yes, remove it
            </SubmitButton>
          </form>
        </details>
      </div>
    </>
  );
}
