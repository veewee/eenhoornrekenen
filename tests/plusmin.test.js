import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { maxDigitsFor } from "../js/core.js";
import { numHTML, LEVELS, levelFacts, helpPlusmin, isBridge, boatSteps, bars, boatHTML, plusmin, MIXED, countsForStars } from "../js/world-plusmin.js";

const EXPECTED = { v10: 11, p10: 65, m10: 65, x10: 130, z20: 135, b20: 72, a20: 337, t100: 738 };

test("elk niveau levert het verwachte aantal feiten", () => {
  assert.deepEqual(LEVELS.map(l => l.id), Object.keys(EXPECTED));
  for (const [id, n] of Object.entries(EXPECTED)) assert.equal(levelFacts(id).length, n, id);
});

test("feiten zijn uniek, niet negatief en rekenkundig juist", () => {
  for (const { id } of LEVELS) {
    const facts = levelFacts(id);
    assert.equal(new Set(facts.map(f => f.key)).size, facts.length, `${id}: dubbele sleutels`);
    for (const f of facts) {
      for (const v of [f.a, f.b, f.c]) assert.ok(v >= 0, `${id}: negatief in ${f.key}`);
      assert.equal(f.c, f.op === "+" ? f.a + f.b : f.a - f.b, f.key);
      assert.ok(f.c <= (id === "t100" ? 100 : 20), f.key);
      assert.ok(f.w > 0, f.key);
    }
  }
});

test("niveaus tot 10 blijven tot 10, vriendjes van 10 vragen het tweede getal", () => {
  for (const id of ["v10", "p10", "m10", "x10"]) for (const f of levelFacts(id)) assert.ok(Math.max(f.a, f.c) <= 10, f.key);
  for (const f of levelFacts("v10")) { assert.equal(f.hide, "b"); assert.equal(f.c, 10); }
});

test("over de brug betekent echt over 10", () => {
  for (const f of levelFacts("b20")) {
    if (f.op === "+") assert.ok(f.a < 10 && f.b < 10 && f.c > 10, f.key);
    else assert.ok(f.a > 10 && f.c < 10, f.key);
  }
});

// Pinned output of the help shown after a fault; the bootjes feature must leave it untouched.
const HELP = JSON.parse(readFileSync(new URL("./help-plusmin.snapshot.json", import.meta.url), "utf8"));
const factByKey = key => LEVELS.flatMap(l => levelFacts(l.id)).find(f => f.key === key);

test("de hulp na een fout blijft letterlijk gelijk", () => {
  for (const [key, html] of Object.entries(HELP)) assert.equal(helpPlusmin(factByKey(key)), html, key);
});

test("de hulp na een fout heeft altijd balkjes en een tip", () => {
  for (const { id } of LEVELS) for (const f of levelFacts(id)) {
    const html = helpPlusmin(f);
    if (f.tens) assert.ok(html.includes('class="blocks"'), f.key);
    else assert.ok(html.includes('class="frames"') && html.includes('class="hint"'), f.key);
  }
});

test("elke oefening van over de brug is een brugoefening", () => {
  for (const f of levelFacts("b20")) assert.ok(isBridge(f), f.key);
});

test("oefeningen zonder brug zijn geen brugoefening, ook niet die op 10 uitkomen", () => {
  for (const id of ["v10", "p10", "m10", "x10", "z20"]) for (const f of levelFacts(id)) assert.ok(!isBridge(f), f.key);
  for (const f of levelFacts("x10").filter(f => f.c === 10 || f.a === 10)) assert.ok(!isBridge(f), f.key);
});

test("alles tot 20 heeft dezelfde brugoefeningen als over de brug", () => {
  const keys = id => levelFacts(id).filter(isBridge).map(f => f.key).sort();
  assert.equal(keys("b20").length, 72);
  assert.deepEqual(keys("a20"), keys("b20"));
});

const fact = key => LEVELS.flatMap(l => levelFacts(l.id)).find(f => f.key === key);

test("8 + 5 als bootje: eerst naar 10, dan de rest", () => {
  const b = boatSteps(fact("8+5c"));
  assert.equal(b.first, 2);
  assert.equal(b.rest, 3);
  assert.deepEqual(b.steps, [
    { answer: 2, ask: "Van 8 naar 10, hoeveel is dat?" },
    { answer: 3, ask: "Hoeveel blijft er over?" },
    { answer: 10, ask: "Hoeveel is 8 + 2?" },
    { answer: 13, ask: "Hoeveel is 10 + 3?" }
  ]);
});

test("5 + 8 wordt niet omgedraaid", () => {
  const b = boatSteps(fact("5+8c"));
  assert.deepEqual(b.steps.map(s => s.answer), [5, 3, 10, 13]);
  assert.equal(b.steps[0].ask, "Van 5 naar 10, hoeveel is dat?");
  assert.equal(b.steps[2].ask, "Hoeveel is 5 + 5?");
});

test("14 − 6 als bootje: eerst terug naar 10", () => {
  const b = boatSteps(fact("14-6c"));
  assert.deepEqual(b.steps, [
    { answer: 4, ask: "Van 14 naar 10, hoeveel is dat?" },
    { answer: 2, ask: "En hoeveel moet er nog af?" },
    { answer: 10, ask: "Hoeveel is 14 − 4?" },
    { answer: 8, ask: "Hoeveel is 10 − 2?" }
  ]);
});

test("elk bootje splitst het tweede getal in twee echte stukken", () => {
  for (const f of levelFacts("b20")) {
    const { first, rest, steps } = boatSteps(f);
    assert.ok(first > 0 && rest > 0 && first + rest === f.b, f.key);
    assert.equal(f.op === "+" ? f.a + first : f.a - first, 10, f.key);
    assert.equal(steps[2].answer, 10, f.key);
    assert.equal(steps[3].answer, f.c, f.key);
  }
});

test("de wereld geeft alleen een bootje bij een brugoefening", () => {
  assert.equal(plusmin.boat(fact("13+4c")), null);
  assert.equal(plusmin.boat(fact("8+5c")).steps.length, 4);
});

const cellsOf = html => [...html.matchAll(/class="cell ([^"]*)"/g)].map(m => m[1]);
const count = (html, cls) => cellsOf(html).filter(c => c === cls).length;

test("balkjes op vraag zijn de balkjes van na een fout, zonder tip", () => {
  for (const { id } of LEVELS) for (const f of levelFacts(id)) {
    assert.equal(bars(f), helpPlusmin(f).replace(/<p class="hint">.*<\/p>$/, ""), f.key);
  }
});

test("balkjes in een bootje tonen de weg naar 10 bij plus", () => {
  const html = bars(fact("8+5c"), { boat: true });
  assert.equal(count(html, "p"), 8);
  assert.equal(count(html, "m hl"), 2);
  assert.equal(count(html, "m r"), 3);
  assert.ok(!html.includes("hint"));
});

test("balkjes in een bootje tonen de weg naar 10 bij min", () => {
  const html = bars(fact("14-6c"), { boat: true });
  assert.equal(count(html, "p"), 8);
  assert.equal(count(html, "x hl"), 4);
  assert.equal(count(html, "x"), 2);
});

const boatOf = key => { const f = fact(key); return [f, boatSteps(f)]; };

test("bootje bij de eerste stap: actief vakje met de ingave, zonder stapbolletjes", () => {
  const [f, b] = boatOf("8+5c");
  const html = boatHTML(f, b, 0, "2", []);
  assert.match(html, /<span class="b act">2<\/span>/);
  assert.doesNotMatch(html, /class="steps"/);
  assert.match(html, /<p class="ask">Van 8 naar 10, hoeveel is dat\?<\/p>/);
});

test("de rest staat pas op de onderste rij als stap 2 klaar is", () => {
  const [f, b] = boatOf("8+5c");
  const before = boatHTML(f, b, 1, "", []);
  assert.doesNotMatch(before, />3</);
  assert.match(before, /<span class="b faint"><\/span>/);
  const after = boatHTML(f, b, 2, "", []);
  assert.equal([...after.matchAll(/<span class="b ok">(\d+)<\/span>/g)].map(m => m[1]).join(","), "2,3");
  assert.match(after, /<span class="r3 rest">3<\/span>/);
});

test("een getoond vakje na twee fouten heeft zijn eigen stijl", () => {
  const [f, b] = boatOf("8+5c");
  assert.match(boatHTML(f, b, 1, "", [0]), /<span class="b show">2<\/span>/);
});

test("een min-bootje gebruikt het echte minteken", () => {
  const [f, b] = boatOf("14-6c");
  const html = boatHTML(f, b, 3, "", []);
  assert.ok(html.includes("−"));
  assert.doesNotMatch(html, />-</);
});

test("een klaar bootje heeft vier groene vakjes", () => {
  const [f, b] = boatOf("14-6c");
  const html = boatHTML(f, b, 4, "", []);
  assert.equal((html.match(/class="b ok"/g) || []).length, 4);
  assert.doesNotMatch(html, /class="b act"/);
});

test("alleen plus of alleen min filtert de gemengde niveaus", () => {
  for (const level of MIXED) {
    const all = plusmin.facts({ level, ops: "+-" });
    const plus = plusmin.facts({ level, ops: "+" }), min = plusmin.facts({ level, ops: "-" });
    assert.ok(plus.length && plus.every(f => f.op === "+"), level);
    assert.ok(min.length && min.every(f => f.op === "-"), level);
    assert.equal(plus.length + min.length, all.length, level);
  }
  assert.deepEqual(MIXED, ["x10", "z20", "b20", "a20", "t100"]);
});

test("niveaus met maar één bewerking negeren de keuze", () => {
  for (const level of ["v10", "p10", "m10"]) assert.deepEqual(plusmin.facts({ level, ops: "-" }), levelFacts(level), level);
});

test("zonder keuze blijft alles zoals vroeger", () => {
  for (const { id } of LEVELS) assert.deepEqual(plusmin.facts({ level: id }), levelFacts(id), id);
});

test("sterren tellen alleen met plus en min samen, of op een niveau met één bewerking", () => {
  assert.equal(countsForStars({ level: "b20", ops: "+-" }), true);
  assert.equal(countsForStars({ level: "b20", ops: "+" }), false);
  assert.equal(countsForStars({ level: "p10", ops: "-" }), true);
  assert.equal(countsForStars({ level: "a20" }), true);
});

test("t100 telt tientallen en eenheden zonder brug", () => {
  const facts = levelFacts("t100"), keys = facts.map(f => f.key);
  for (const f of facts) {
    assert.equal(f.tens, true, f.key);
    assert.equal(f.hide, "c", f.key);
    assert.equal(isBridge(f), false, f.key);
    assert.equal(plusmin.boat(f), null, f.key);
    const unitsA = f.a % 10, unitsB = f.b % 10;
    assert.ok(!(unitsA && unitsB && f.b >= 10), `rekenen binnen de eenheden: ${f.key}`);
  }
  assert.ok(keys.includes("76-70c") && keys.includes("13-10c") && keys.includes("60+40c"));
});

test("alleen plus en alleen min in t100", () => {
  const plus = plusmin.facts({ level: "t100", ops: "+" }), min = plusmin.facts({ level: "t100", ops: "-" });
  assert.equal(plus.length, 207);
  assert.equal(min.length, 531);
  assert.ok(plus.every(f => f.op === "+") && min.every(f => f.op === "-"));
  assert.equal(countsForStars({ level: "t100", ops: "+-" }), true);
  assert.equal(countsForStars({ level: "t100", ops: "+" }), false);
});

test("het antwoord 100 vraagt drie cijfers", () => {
  assert.equal(maxDigitsFor([levelFacts("t100").find(f => f.key === "60+40c")], false), 3);
});

test("getallen krijgen kleur: tientallen groen, eenheden geel", () => {
  assert.equal(numHTML(70), '<span class="tn">70</span>');
  assert.equal(numHTML(3), '<span class="en">3</span>');
  assert.equal(numHTML(76), '<span class="tn">7</span><span class="en">6</span>');
  assert.equal(numHTML(100), '<span class="tn">100</span>');
});

const rods = html => (html.match(/class="rod[ "]/g) || []).length;
const dots = html => (html.match(/class="bol[ "]/g) || []).length;

test("de hulp bij t100 tekent staafjes van tien en bolletjes, zonder zin", () => {
  const min = helpPlusmin(fact("76-6c"));
  assert.ok(min.includes('class="blocks"') && min.includes('class="tesum"') && !min.includes('class="hint"'));
  assert.equal(rods(min), 7);
  assert.equal(dots(min), 6);
  assert.equal((min.match(/class="bol x"/g) || []).length, 6);
  const tens = helpPlusmin(fact("60+40c"));
  assert.equal(rods(tens), 10);
  assert.equal(dots(tens), 0);
  assert.equal((tens.match(/class="tgrp"/g) || []).length, 2);
  const mixed = helpPlusmin(fact("3+80c"));
  assert.equal(rods(mixed), 8);
  assert.equal(dots(mixed), 3);
  assert.equal((helpPlusmin(fact("100-40c")).match(/class="rod x"/g) || []).length, 4);
});

test("bars en hulp zijn gelijk voor t100 en bevatten geen rommel", () => {
  for (const f of levelFacts("t100")) {
    const html = helpPlusmin(f);
    assert.equal(bars(f), html, f.key);
    assert.equal(bars(f, { boat: true }), html, f.key);
    assert.ok(!/undefined|NaN/.test(html), f.key);
    assert.ok(rods(html) <= 10 && dots(html) <= 18, f.key);
  }
});

test("tiental + tiental weegt in t100 zwaar genoeg: ongeveer een derde van de plus-oefeningen, zoals op het huiswerk", () => {
  const plus = plusmin.facts({ level: "t100", ops: "+" });
  const share = plus.filter(f => f.a % 10 === 0 && f.b % 10 === 0).reduce((s, f) => s + f.w, 0) / plus.reduce((s, f) => s + f.w, 0);
  assert.ok(share > 0.33 && share < 0.4, String(share));
});

test("tiental min tiental weegt in t100 ongeveer een derde van de min-oefeningen", () => {
  const min = plusmin.facts({ level: "t100", ops: "-" });
  const share = min.filter(f => f.a % 10 === 0 && f.b % 10 === 0).reduce((s, f) => s + f.w, 0) / min.reduce((s, f) => s + f.w, 0);
  assert.ok(share > 0.3 && share < 0.4, String(share));
});
