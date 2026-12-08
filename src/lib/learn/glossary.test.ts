import { test } from "node:test";
import assert from "node:assert/strict";
import { glossary } from "./glossary";
import { HOWS } from "@/lib/recommend/how";

test("the glossary is A to Z, each term once, with every How? explanation in it", () => {
  const terms = glossary();
  const names = terms.map((t) => t.term);
  assert.deepEqual(names, [...names].sort((a, b) => a.localeCompare(b, "en", { sensitivity: "base" })));
  assert.equal(new Set(names.map((n) => n.toLowerCase())).size, names.length);
  // Every How? explanation is in it, under its own name or the word it is filed under.
  const texts = new Set(terms.map((t) => t.text));
  for (const h of HOWS) assert.ok(texts.has(h.text), `missing ${h.term}`);
  assert.ok(names.includes("Corking in") && names.includes("Air temperature range") && names.includes("Klister"));
  // Filed under the word: "Klister: how to apply" sits right after "Klister".
  assert.equal(names[names.indexOf("Klister") + 1], "Klister: how to apply");
  assert.ok(terms.every((t) => t.text.length > 20 && !/[<>]/.test(t.text)));
});

test("every snow type has its explanation, in the glossary too", async () => {
  const { SNOW_TYPES } = await import("@/lib/catalogue/vocab");
  const { SNOW_TYPE_HELP } = await import("@/lib/catalogue/labels");
  const texts = new Set(glossary().map((t) => t.text));
  for (const t of SNOW_TYPES) {
    assert.ok(SNOW_TYPE_HELP[t]?.length > 20, `no explanation for ${t}`);
    assert.ok(texts.has(SNOW_TYPE_HELP[t]), `${t} missing from the glossary`);
  }
});
