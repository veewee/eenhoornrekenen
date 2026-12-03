import { test } from "node:test";
import assert from "node:assert/strict";
import { resultText } from "../js/parent.js";

test("een gewone poging toont de tijd", () => {
  assert.equal(resultText({ ok: true, ms: 2400 }), "juist in 2,4 s");
  assert.equal(resultText({ ok: false, ms: 900 }), "fout in 0,9 s");
});

test("een bootje-poging toont geen tijd", () => {
  assert.equal(resultText({ ok: true, ms: 9000, boat: true }), "juist met een bootje");
  assert.equal(resultText({ ok: false, ms: 9000, boat: true }), "fout met een bootje");
});
