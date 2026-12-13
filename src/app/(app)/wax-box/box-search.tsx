"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { boxHref } from "@/lib/wax-box/quick";

// The search at the top of Wax box (layout 4). The list follows what is typed,
// a moment after typing stops; it is still a plain GET form, so Search works
// before the page's JavaScript has loaded.
const PAUSE = 350;

export function BoxSearch() {
  const router = useRouter();
  const path = usePathname();
  const params = useSearchParams();
  const box = params.get("box") ?? "";
  const [q, setQ] = useState(params.get("q") ?? "");
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => () => clearTimeout(timer.current), []);

  const go = (text: string) => {
    clearTimeout(timer.current);
    // Waxes just added stay marked only until the next search.
    if (path === "/wax-box") router.replace(boxHref({ q: text, box }), { scroll: false });
  };

  return (
    <form
      role="search"
      action="/wax-box"
      onSubmit={(e) => {
        e.preventDefault();
        go(q);
      }}
      className="flex gap-2"
    >
      {box && <input type="hidden" name="box" value={box} />}
      <label className="sr-only" htmlFor="box-search">
        Find a wax to add, or one in your box
      </label>
      <input
        id="box-search"
        name="q"
        type="search"
        value={q}
        onChange={(e) => {
          const text = e.target.value;
          setQ(text);
          clearTimeout(timer.current);
          timer.current = setTimeout(() => go(text), PAUSE);
        }}
        placeholder="Find a wax: brand, name or type"
        autoComplete="off"
        className="min-h-11 min-w-0 flex-1 rounded-lg border border-line bg-surface px-3 text-base"
      />
      <button type="submit" className="min-h-11 shrink-0 rounded-lg border border-line bg-surface px-4 active:bg-tile">
        Search
      </button>
    </form>
  );
}
