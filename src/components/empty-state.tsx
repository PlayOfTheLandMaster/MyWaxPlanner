import Link from "next/link";
import { btnLink } from "@/components/ui";

/**
 * An empty list: one line saying what goes here, and one button to add the
 * first item (the UX plan, 3.6). A screen with nothing in it should never be
 * a dead end.
 */
export function EmptyState({ children, href, label }: { children: React.ReactNode; href: string; label: string }) {
  return (
    <div className="flex flex-col items-start gap-3 rounded-xl border border-line bg-surface p-4">
      <p className="text-muted">{children}</p>
      <Link href={href} className={btnLink}>
        {label}
      </Link>
    </div>
  );
}
