"use client";

// A wax box group (Glide, Grip, …) that folds from its heading. Every group
// starts folded on every visit (the owner's call, one group at a time:
// Glide and Grip, then Cleaners and solvents, then Consumables), unless it
// holds a wax just added, so the "added" mark is never hidden. Opening one
// is not remembered, so nothing is kept on the device.
export function BoxFold({
  forceOpen,
  heading,
  children,
}: {
  forceOpen: boolean;
  heading: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <details open={forceOpen}>
      <summary className="mb-2 flex min-h-11 cursor-pointer items-center gap-2 font-semibold">{heading}</summary>
      {children}
    </details>
  );
}
