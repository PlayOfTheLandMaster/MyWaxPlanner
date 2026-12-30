"use server";

import { refresh } from "next/cache";
import { loadFormOptions } from "@/lib/history/load";
import { loadShop } from "@/lib/shop/load";
import { dayLayers, MAX_DAY_LAYERS, readDayWax, stillInBox, type DayWax } from "@/lib/shop/day-wax";
import { createClient } from "@/lib/supabase/server";

export type DayWaxState = { error?: string };

const NOT_SAVED = "Today's wax was not saved. Check the connection and try again.";

async function write(change: (now: DayWax | null, waxes: Awaited<ReturnType<typeof loadFormOptions>>["waxes"]) => DayWax | string): Promise<DayWaxState> {
  try {
    const shop = await loadShop();
    if (!shop?.org) return { error: "Add your shop first." };
    const supabase = await createClient();
    const { waxes } = await loadFormOptions(supabase);
    const next = change(readDayWax(shop.org.day_wax), waxes);
    if (typeof next === "string") return { error: next };
    // A refused update is not an error, so ask for the row back.
    const { data, error } = await supabase.from("organizations").update({ day_wax: next }).eq("id", shop.org.id).select("id");
    if (error || !data?.length) return { error: NOT_SAVED };
  } catch {
    return { error: NOT_SAVED };
  }
  refresh();
  return {};
}

/** Set Today's Wax, or Change: the waxes picked, checked against the shop's own box. */
export async function setDayWax(form: FormData): Promise<DayWaxState> {
  const picked = (name: string) => form.getAll(name).filter((v): v is string => typeof v === "string" && v !== "");
  const [glide, grip] = [picked("glide"), picked("grip")];
  return write((_, waxes) => {
    if (glide.length + grip.length === 0) return "Choose a wax first.";
    if (glide.length + grip.length > MAX_DAY_LAYERS) return `At most ${MAX_DAY_LAYERS} layers.`;
    const layers = dayLayers(glide, grip, waxes);
    if (layers.length < glide.length + grip.length) return "One of those waxes is no longer in your wax box. Choose another.";
    return { set_at: new Date().toISOString(), cleared: false, layers };
  });
}

/** Clear keeps the waxes, so Use the last one again can bring them back. */
export async function clearDayWax(): Promise<DayWaxState> {
  return write((now) => (now ? { ...now, cleared: true } : "There is no wax to clear."));
}

export async function repeatDayWax(): Promise<DayWaxState> {
  return write((now, waxes) => {
    const layers = stillInBox(now, waxes);
    return layers.length > 0 ? { set_at: new Date().toISOString(), cleared: false, layers } : "Those waxes are no longer in your wax box.";
  });
}
