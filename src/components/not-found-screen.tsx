import Link from "next/link";

/**
 * A session, wax, pair of skis, skier, venue or video that is not there any
 * more (deleted, or a link to someone else's), or an address that never
 * existed. Next's own 404 page had no way back, which in the installed app
 * (no address bar) meant closing it.
 */
export function NotFoundScreen() {
  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-4 px-4 py-6">
      <section className="flex flex-col gap-3 rounded-2xl border border-line bg-surface p-4">
        <h1 className="text-2xl font-bold">Not found</h1>
        <p>This isn&apos;t here. It may have been deleted, or the link is out of date.</p>
        <Link href="/" className="inline-flex min-h-11 items-center justify-center rounded-lg bg-accent px-4 font-semibold text-on-accent active:opacity-70">
          Go to Today
        </Link>
      </section>
    </main>
  );
}
