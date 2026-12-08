import { FLUORO_LABELS } from "@/lib/catalogue/labels";
import type { FluoroStatus } from "@/lib/catalogue/vocab";

/**
 * A wax's fluoro mark as a small pill (the owner's request): "Fluoro-free",
 * or "Low fluoro" / "High fluoro" in the warning colour. Nothing for a wax
 * whose status is not known, which is most of the shared list, or where
 * fluoro does not apply (a cleaner).
 */
export function FluoroBadge({ status }: { status: FluoroStatus }) {
  if (status === "unknown" || status === "not_applicable") return null;
  return (
    <span className={`ml-2 inline-block rounded-full bg-tile px-2 py-0.5 align-middle text-xs font-medium ${status === "fluoro_free" ? "" : "text-danger"}`}>
      {FLUORO_LABELS[status]}
    </span>
  );
}
