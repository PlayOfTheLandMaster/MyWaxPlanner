import { RATING_WORDS } from "@/lib/history/vocab";

const choice =
  "group flex min-h-16 flex-col items-center justify-center rounded-xl border border-line bg-surface px-0.5 text-center leading-tight active:bg-tile has-[:checked]:border-accent has-[:checked]:bg-accent has-[:checked]:text-on-accent has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-accent";

/** One question, 1 to 5, for the pages a skier opens without an account. */
export function Rating({ name, legend }: { name: string; legend: string }) {
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-2 text-lg font-semibold">{legend}</legend>
      <div className="grid grid-cols-5 gap-1.5">
        {[1, 2, 3, 4, 5].map((n) => (
          <label key={n} className={choice}>
            <input type="radio" name={name} value={n} className="sr-only" />
            <span className="text-xl font-bold">{n}</span>
            <span className="whitespace-nowrap text-xs tracking-tight text-muted group-has-[:checked]:text-on-accent">{RATING_WORDS[n]}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
