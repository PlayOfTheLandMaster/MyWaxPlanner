import Link from "next/link";
import { btnLink, pageMain } from "@/components/ui";

/**
 * A session, wax, pair of skis, skier, venue or video that is not there any
 * more (deleted, or a link to someone else's), or an address that never
 * existed. Next's own 404 page had no way back, which in the installed app
 * (no address bar) meant closing it.
 */
export function NotFoundScreen() {
  return (
    <main className={pageMain}>
      <section className="flex flex-col gap-3 rounded-2xl border border-line bg-surface p-4">
        <h1 className="text-2xl font-bold">Not found</h1>
        <p>This isn&apos;t here. It may have been deleted, or the link is out of date.</p>
        <Link href="/" className={btnLink}>
          Go to Today
        </Link>
      </section>
    </main>
  );
}
