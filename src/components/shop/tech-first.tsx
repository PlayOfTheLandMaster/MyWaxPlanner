import Link from "next/link";
import { panel } from "@/components/fold";
import { btnLink } from "@/components/ui";
import { staffRows, type StaffRow } from "@/lib/shop/tech";
import { TechRows } from "./tech-ask";

/**
 * A wax job goes no further until its tech is picked (the owner's rule, 31
 * December 2026). Asked where the job starts, so every way in meets it, and a
 * pick shows the job in its place.
 */
export function TechFirst({ staff, staffHref }: { staff: StaffRow[]; staffHref: string }) {
  return (
    <section aria-labelledby="who-h" className={panel}>
      <div className="flex flex-col gap-1 p-4">
        <h2 id="who-h" className="text-xl font-semibold">
          Who is waxing?
        </h2>
        <p className="text-sm text-muted">
          {staff.length > 0 ? "Pick a name to go on. It stays picked on this device for today." : "Every wax job carries the name of who waxed. Add your staff first."}
        </p>
        {staff.length === 0 && (
          <Link href={staffHref} className={`${btnLink} mt-2 self-start`}>
            Add staff
          </Link>
        )}
      </div>
      <TechRows tech={null} staff={staffRows(staff)} />
    </section>
  );
}
