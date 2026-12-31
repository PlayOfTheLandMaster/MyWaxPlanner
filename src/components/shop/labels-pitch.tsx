import Link from "next/link";

/** What Ski labels does for a shop, in a few words: for one not ticked for them. */
export function LabelsPitch() {
  return (
    <section aria-labelledby="pitch-h" className="flex flex-col gap-2 rounded-2xl border border-line bg-surface p-4">
      <h2 id="pitch-h" className="text-xl font-semibold">
        Put your shop on every ski you wax
      </h2>
      <p>
        Ski labels print from the wax job, with your logo, the customer&apos;s initials and a QR code. One label stays on each pair. A scan shows what you put on last,
        with a link to your website.
      </p>
      <Link href="/s/sample" target="_blank" prefetch={false} className="inline-flex min-h-11 items-center self-start font-semibold text-link underline">
        See what a customer sees
      </Link>
      <p className="text-sm text-muted">A paid extra for shops. To add it, write to us under Feedback on this page, below.</p>
    </section>
  );
}
