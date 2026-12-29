/** Every ski label's page: one solid card, as no text sits on the background photo. */
export default function LabelLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col px-4 py-6">
      <div className="flex flex-col gap-5 rounded-2xl border border-line bg-surface p-4">{children}</div>
    </main>
  );
}
