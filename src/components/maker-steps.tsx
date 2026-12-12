// The maker's own way to put a wax on (products.maker_steps), read off its
// site or catalogue and put into plain English, so it names no maker. Folded:
// the app's own steps come first; this is the label on the tin, for checking.
// Plain text, never HTML.

export function MakerSteps({ steps, open = false }: { steps: string | null | undefined; open?: boolean }) {
  if (!steps) return null;
  return (
    <details open={open} className="text-sm">
      <summary className="flex min-h-11 cursor-pointer list-none items-center gap-1 text-link [&::-webkit-details-marker]:hidden">
        The maker&apos;s steps
      </summary>
      <p className="pb-2 whitespace-pre-wrap">{steps}</p>
    </details>
  );
}
