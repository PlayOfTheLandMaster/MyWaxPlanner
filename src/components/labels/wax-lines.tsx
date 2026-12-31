import type { LabelWaxes } from "@/lib/labels/view";

/** The waxes on a ski label's page, or that they are private. Drawn on the server for a real label and in the browser for the sample. */
export function WaxLines({ waxes, waxedOn, waxedBy }: { waxes: LabelWaxes; waxedOn: string | null; waxedBy: string | null }) {
  return (
    <>
      <div>
        <p className="text-muted">{waxes.heading}</p>
        <h1 className="text-3xl font-bold break-words">{waxes.name}</h1>
        {(waxedOn || waxedBy) && <p>{["Waxed", waxedOn, waxedBy && `by ${waxedBy}`].filter(Boolean).join(" ")}</p>}
      </div>
      {waxes.under.length > 0 && (
        <dl>
          {waxes.under.map(([k, v], i) => (
            <div key={i} className="flex justify-between gap-4 py-1">
              <dt className="shrink-0 text-muted">{k}</dt>
              <dd className="min-w-0 text-right font-semibold break-words">{v}</dd>
            </div>
          ))}
        </dl>
      )}
    </>
  );
}
