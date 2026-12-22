import Link from "next/link";

export const rowClass = "flex min-h-14 items-center gap-3 px-4 py-2 active:bg-tile";

/** One row of a panel: a title, an optional line under it, and an arrow. A PDF opens in a new tab, as a file, not a page of the app. */
export function Row({ href, title, detail, file }: { href: string; title: string; detail?: string; file?: boolean }) {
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
