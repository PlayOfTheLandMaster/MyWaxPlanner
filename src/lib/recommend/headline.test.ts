import { test } from "node:test";
import assert from "node:assert/strict";
import { headlines } from "./headline";
import type { LayerPlan, Pick } from "./engine";

const pick = (name: string) => ({ product: { name }, score: 1, fit: "good", reasons: [] }) as unknown as Pick;
const layer = (zone: "glide" | "grip", role: string, p: Pick | null): LayerPlan =>
  ({ zone, role, categories: [], pick: p, boxFits: true, market: [], note: null }) as LayerPlan;

test("leads with the temperature layer for glide and the kick layer for grip", () => {
  const h = headlines([
    layer("glide", "base", pick("Base")),
    layer("glide", "temperature", pick("Blue")),
    layer("grip", "binder", pick("Binder")),
    layer("grip", "kick", pick("Kick")),
  ]);
  assert.deepEqual(
    h.map((x) => [x.zone, (x.pick.product as { name: string }).name]),
    [
      ["glide", "Blue"],
      ["grip", "Kick"],
    ],
  );
});

test("falls back to the zone's first pick, and skips a zone with none", () => {
  const h = headlines([layer("glide", "temperature", null), layer("glide", "liquid", pick("Liquid")), layer("grip", "kick", null)]);
  assert.deepEqual(
    h.map((x) => x.layer.role),
    ["liquid"],
  );
});
