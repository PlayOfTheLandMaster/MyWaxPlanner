import { Suspense } from "react";
import { SubmitButton } from "@/components/submit-button";
import Link from "next/link";
import { BackLink } from "@/components/nav-trail";
import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { CATEGORY_GROUPS, CATEGORY_LABELS } from "@/lib/catalogue/labels";
import { cataloguePhotoUrls, loadBox, loadBrands, loadProducts } from "@/lib/wax-box/load";
import { searchWaxes } from "@/lib/wax-box/search";
import { rangeText } from "@/lib/wax-box/describe";
import { WaxForm } from "../wax-form";
import { addKnownWax, addWax } from "../actions";
import { currentUser } from "@/lib/auth/current-user";

export const metadata: Metadata = { title: "Add a wax · My Wax Planner" };

// The toggle above the search: everything, or one group. Consumables (one
// fiberlene today) are found under All.
const KINDS = [
  { key: "", label: "All" },
  { key: "glide", label: "Glide" },
  { key: "grip", label: "Grip" },
  { key: "solvent", label: "Cleaners" },
] as const;

const SHOWN = 60;

function addHref(q: string, kind: string) {
  const params = new URLSearchParams();
  if (q) params.set("q", q);
  if (kind) params.set("kind", kind);
  const qs = params.toString();
  return qs ? `/wax-box/add?${qs}` : "/wax-box/add";
}

export default function AddWaxPage({ searchParams }: PageProps<"/wax-box/add">) {
  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-6 px-4 py-6">
      <div>
        <BackLink fallback="/wax-box" />
        <h1 className="text-2xl font-bold">Add a wax</h1>
        <p className="text-sm text-muted">
          One at a time. Look for it on the shared list first; type it in below only if it isn&apos;t there.
        </p>
      </div>

      <Suspense fallback={<p className="text-muted">Loading…</p>}>
        <Find searchParams={searchParams} />
      </Suspense>

      <section className="flex flex-col gap-4">
        <div>
          <h2 className="text-lg font-semibold">Add a new wax not on the list</h2>
          <p className="mt-1 text-sm text-muted">
            Copy what&apos;s on the label. Only the brand, name and type are needed; the temperature range is what
            recommendations use most.
          </p>
        </div>
        <Suspense fallback={<p className="text-muted">Loading…</p>}>
          <NewWaxForm />
        </Suspense>
      </section>
    </main>
  );
}

/**
 * Finding a wax that is already known: one the user typed in before and later
 * took out of the box, or one from the shared catalogue if one has been loaded.
 * A plain GET form, so it works before the page's JavaScript has loaded.
 */
async function Find({ searchParams }: { searchParams: PageProps<"/wax-box/add">["searchParams"] }) {
  const params = await searchParams;
  const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v ?? "");
  const q = first(params.q).trim();
  const kind = KINDS.find((k) => k.key && k.key === first(params.kind))?.key ?? "";
  const group = CATEGORY_GROUPS.find((g) => g.key === kind);

  const supabase = await createClient();
  const [products, box] = await Promise.all([loadProducts(supabase), loadBox(supabase)]);
  const inBox = new Set(box.map((r) => r.product.id));

  // Nothing to find until there is something not already in the box.
  if (products.every((p) => inBox.has(p.id))) return null;
  const others = products.filter((p) => !inBox.has(p.id)).length;

  // Up to SHOWN results; "swix" + Grip alone is 29, and a cut-off list once hid every Swix hard wax behind its klisters.
  const matches = searchWaxes(products, q, inBox, Infinity, group?.categories);
  const results = matches.slice(0, SHOWN);
  // Shared waxes can carry a picture for everyone; it helps tell two "Polar"s apart.
  const pictures = await cataloguePhotoUrls(supabase, results.map((p) => p.photo_path), 112);

  return (
    <section className="flex flex-col gap-3 rounded-xl border border-line bg-surface p-3">
      {/* It searches the shared list as well as waxes the skier typed in before;
          "Find a wax you've added before" hid that list from a new skier, who
          then typed every wax in by hand (the workflow review). */}
      <div>
        <h2 className="font-semibold">Find your wax on the shared list</h2>
        <p className="mt-1 text-sm text-muted">
          {others} {others === 1 ? "wax" : "waxes"} copied from the makers&apos; labels, and any you typed in before. Search, then tap
          Add: nothing to fill in.
        </p>
      </div>
      {/* Links, not buttons: each keeps what was typed and works before the page's JavaScript has loaded. */}
      <nav aria-label="Type of wax" className="flex flex-wrap gap-2">
        {KINDS.map((k) => {
          const on = k.key === kind;
          return (
            <Link
              key={k.key || "all"}
              href={addHref(q, k.key)}
              replace
              scroll={false}
              aria-current={on ? "true" : undefined}
              className={`flex min-h-11 items-center rounded-full border px-4 text-sm ${on ? "border-accent bg-accent font-semibold text-on-accent" : "border-line active:bg-tile"}`}
            >
              {k.label}
            </Link>
          );
        })}
      </nav>
      <form role="search" action="/wax-box/add" className="flex gap-2">
        {kind && <input type="hidden" name="kind" value={kind} />}
        <label className="sr-only" htmlFor="wax-search">
          Brand, name or type
        </label>
        <input
          id="wax-search"
          name="q"
          type="search"
          defaultValue={q}
          placeholder="Brand, name or type"
          className="min-h-11 min-w-0 flex-1 rounded-lg border border-line bg-page px-3 text-base"
        />
        <button type="submit" className="min-h-11 shrink-0 rounded-lg border border-line px-4 active:bg-tile">
          Search
        </button>
      </form>

      {q && results.length === 0 && (
        <p className="text-sm text-muted">
          Nothing {group ? `in ${group.label.toLowerCase()} ` : ""}matches “{q}” — {group ? "try All, or " : ""}add it as a new wax below.
        </p>
      )}

      {matches.length > results.length && (
        <p className="text-sm text-muted">
          Showing the first {results.length} of {matches.length}. Add a word to narrow it, such as a colour or a code.
        </p>
      )}

      {results.length > 0 && (
        <ul className="flex flex-col divide-y divide-line">
          {results.map((p) => {
            const range = rangeText(p);
            return (
              <li key={p.id} className="flex items-center justify-between gap-3 py-2">
                {p.photo_path && pictures.get(p.photo_path) && (
                  // eslint-disable-next-line @next/next/no-img-element -- a signed, short-lived URL from a private bucket
                  <img src={pictures.get(p.photo_path)} alt="" loading="lazy" className="size-12 shrink-0 rounded-lg bg-tile object-cover" />
                )}
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">
                    {p.brand.name} {p.name}
                  </p>
                  <p className="truncate text-sm text-muted">
                    {CATEGORY_LABELS[p.category]}
                    {range ? ` · ${range}` : ""}
                  </p>
                </div>
                <form action={addKnownWax.bind(null, p.id)}>
                  <SubmitButton
                    pendingLabel="Adding…"
                    className="min-h-11 shrink-0 rounded-lg bg-accent px-4 text-sm font-semibold text-on-accent active:opacity-70 disabled:opacity-60"
                  >
                    Add
                  </SubmitButton>
                </form>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

async function NewWaxForm() {
  const [brands, user] = await Promise.all([loadBrands(await createClient()), currentUser()]);
  return <WaxForm brands={brands} save={addWax} submitLabel="Add to wax box" photoUserId={user?.id} />;
}
