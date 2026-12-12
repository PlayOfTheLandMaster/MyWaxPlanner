"use client";

import { useEffect, useRef } from "react";

/**
 * Inside Compare's Filter form: on Apply Filter, the sessions ticked in the
 * list below go with it (the list is another form, so its ticks would
 * otherwise be dropped by the reload). The ids the page opened with are
 * replaced by what is ticked now, so an untick counts too. Without
 * JavaScript, the ids the page opened with still ride along as hidden fields.
 */
export function CarryTicks() {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const form = ref.current?.closest("form");
    if (!form) return;
    const onSubmit = () => {
      const ticked = [...document.querySelectorAll<HTMLInputElement>('input[type="checkbox"][name="ids"]')].filter((el) => el.checked && el.form !== form);
      for (const el of [...form.querySelectorAll<HTMLInputElement>('input[type="hidden"][name="ids"]')]) el.remove();
      for (const el of ticked) {
        const hidden = document.createElement("input");
        hidden.type = "hidden";
        hidden.name = "ids";
        hidden.value = el.value;
        form.appendChild(hidden);
      }
    };
    form.addEventListener("submit", onSubmit);
    return () => form.removeEventListener("submit", onSubmit);
  }, []);
  return <span ref={ref} hidden />;
}
