export const MINUS = "−";

export const LEVELS = [
  {id:"v10", name:"Vriendjes van 10", ex:"7 + ? = 10", col:"var(--pink)"},
  {id:"p10", name:"Plus tot 10", ex:"4 + 3", col:"var(--sun)"},
  {id:"m10", name:"Min tot 10", ex:"9 " + MINUS + " 5", col:"var(--mint)"},
  {id:"x10", name:"Plus en min tot 10", ex:"door elkaar", col:"var(--blue)"},
  {id:"z20", name:"Tot 20, zonder brug", ex:"13 + 4 en 17 " + MINUS + " 5", col:"var(--lilac)"},
  {id:"b20", name:"Tot 20, over de brug", ex:"8 + 5 en 13 " + MINUS + " 6", col:"var(--pink)"},
  {id:"a20", name:"Alles tot 20", ex:"de grote uitdaging", col:"var(--sun)"},
  {id:"t100", name:"Tot 100, tientallen en eenheden", ex:"20 + 50 en 76 " + MINUS + " 6", col:"var(--mint)"}
];

// The key format a+op+b+hide is what v1 stored its hard weights under; keep it so migrated weights still match.
function fact(a, op, b, hide, w){ const c = op === "+" ? a + b : a - b; return {a, op, b, c, hide:hide||"c", w:w||1, key:a+op+b+(hide||"c")}; }

// Levels that mix plus and minus; only these follow the "+", "-" or "+-" choice.
export const MIXED = ["x10", "z20", "b20", "a20", "t100"];
const onlyOps = cfg => MIXED.includes(cfg.level) && (cfg.ops === "+" || cfg.ops === "-");

// A level's stars mean the whole level, so a round with only plus or only minus does not earn them.
export const countsForStars = cfg => !onlyOps(cfg);

export function levelFacts(id){
  const out = [];
  const p10 = () => { for (let a=0;a<=10;a++) for (let b=0;b<=10-a;b++){ if (a+b===0) continue; out.push(fact(a,"+",b,"c",(a===0||b===0)?.35:1)); } };
  const m10 = () => { for (let a=1;a<=10;a++) for (let b=0;b<=a;b++) out.push(fact(a,"-",b,"c",(b===0||b===a)?.35:1)); };
  const z20 = w => { for (let t=0;t<=8;t++){ const a=10+t; for (let b=1;b<=9-t;b++){ out.push(fact(a,"+",b,"c",w)); out.push(fact(b,"+",a,"c",w*.5)); } }
                     for (let a=11;a<=19;a++) for (let b=1;b<=a-10;b++) out.push(fact(a,"-",b,"c",w)); };
  const b20 = w => { for (let a=2;a<=9;a++) for (let b=2;b<=9;b++) if (a+b>10) out.push(fact(a,"+",b,"c",w));
                     for (let a=11;a<=18;a++) for (let b=2;b<=9;b++) if (b>a-10) out.push(fact(a,"-",b,"c",w)); };
  // Tens and units without a bridge: the "tens" flag selects the coloured help.
  const t100 = () => {
    const add = (a, op, b, w) => { const f = fact(a, op, b, "c", w); f.tens = true; out.push(f); };
    for (let ta=10; ta<=90; ta+=10){
      for (let tb=10; ta+tb<=100; tb+=10) add(ta, "+", tb, 2);
      for (let e=1; e<=9; e++){ add(ta, "+", e, 1); add(e, "+", ta, 1); }
    }
    for (let ta=20; ta<=100; ta+=10) for (let tb=10; tb<ta; tb+=10) add(ta, "-", tb, 1);
    for (let a=11; a<=99; a++){
      if (a % 10 === 0) continue;
      add(a, "-", a % 10, 1);
      for (let tb=10; tb<=a-a%10; tb+=10) add(a, "-", tb, .25);
    }
  };
  if (id==="v10") for (let a=0;a<=10;a++) out.push(fact(a,"+",10-a,"b",(a===0||a===10)?.3:1));
  if (id==="p10") p10();
  if (id==="m10") m10();
  if (id==="x10"){ p10(); m10(); }
  if (id==="z20") z20(1);
  if (id==="b20") b20(1);
  if (id==="t100") t100();
  if (id==="a20"){ p10(); m10(); out.forEach(f => f.w *= .3); z20(.7); b20(1.3); }
  return out;
}

// Crossing ten: the boat strategy (first to 10, then the rest) only applies to these.
export const isBridge = f => f.hide === "c" && (f.op === "+" ? f.a < 10 && f.b < 10 && f.c > 10 : f.a > 10 && f.b < 10 && f.c < 10);

// Always split the second number, as in class: 5 + 8 is 5 + 5 + 3, never turned around.
export function boatSteps(f){
  const plus = f.op === "+", o = plus ? "+" : MINUS;
  const first = plus ? 10 - f.a : f.a - 10, rest = f.b - first;
  return { first, rest, steps: [
    { answer: first, ask: `Van ${f.a} naar 10, hoeveel is dat?` },
    { answer: rest, ask: plus ? "Hoeveel blijft er over?" : "En hoeveel moet er nog af?" },
    { answer: 10, ask: `Hoeveel is ${f.a} ${o} ${first}?` },
    { answer: f.c, ask: `Hoeveel is 10 ${o} ${rest}?` }
  ] };
}

// One grid for both rows, so the 10 lines up under "a op first". step 4 means done; shown lists revealed steps.
export function boatHTML(f, { rest, steps }, step, input, shown){
  const o = f.op === "+" ? "+" : MINUS;
  const op = (cls = "") => `<span class="op${cls}">${o}</span>`;
  const box = i => step > i ? `<span class="b ${shown.includes(i) ? "show" : "ok"}">${steps[i].answer}</span>`
    : step === i ? `<span class="b act">${input}</span>` : '<span class="b"></span>';
  return '<div class="boot">'
    + `<span>${f.a}</span>${op()}<span>${f.b}</span><span class="op">=</span>`
    + `<span>${f.a}</span>${op()}${box(0)}${op()}${box(1)}<span></span><span></span>`
    + '<span class="hull"></span>'
    + `<span class="r3 ten">${box(2)}</span>${op(" r3 c8")}`
    + (step > 1 ? `<span class="r3 rest">${rest}</span>` : '<span class="r3 rest"><span class="b faint"></span></span>')
    + `<span class="op r3 c10">=</span><span class="r3 c11">${box(3)}</span></div>`
    + (step < 4 ? `<p class="ask">${steps[step].ask}</p>` : "");
}

function cellsFor(f){
  const cells = Array(Math.max(f.a, f.c) > 10 ? 20 : 10).fill("");
  for (let i=0;i<f.a;i++) cells[i] = "p";
  if (f.op === "+"){ if (f.hide !== "b") for (let i=f.a;i<f.a+f.b;i++) cells[i] = "m"; }
  else for (let i=f.a-f.b;i<f.a;i++) cells[i] = "x";
  return cells;
}

// Inside a boat the ring marks the part that goes to 10 (filled up for plus, taken away for minus).
function boatCellsFor(f){
  const cells = Array(20).fill("");
  if (f.op === "+"){
    for (let i=0;i<f.a;i++) cells[i] = "p";
    for (let i=f.a;i<10;i++) cells[i] = "m hl";
    for (let i=10;i<f.c;i++) cells[i] = "m r";
  } else {
    for (let i=0;i<f.c;i++) cells[i] = "p";
    for (let i=f.c;i<10;i++) cells[i] = "x";
    for (let i=10;i<f.a;i++) cells[i] = "x hl";
  }
  return cells;
}

function framesHTML(cells){
  let html = '<div class="frames">';
  for (let fr=0; fr<cells.length/10; fr++){ html += '<div class="frame">' + cells.slice(fr*10, fr*10+10).map(c => `<span class="cell ${c}"></span>`).join("") + "</div>"; }
  return html + "</div>";
}

function hintFor(f){
  if (f.op === "+"){
    if (f.hide === "b") return "Hoeveel lege vakjes zijn er nog?";
    const big = Math.max(f.a,f.b), small = Math.min(f.a,f.b);
    if (f.c > 10 && big < 10){ const fill = 10 - big; return (f.a < f.b ? `Draai om: ${big} + ${small}. ` : "") + `${big} + ${fill} = 10, en dan nog ${small-fill} erbij.`; }
    if (f.c > 10) return `Kijk naar de eenheden: ${big%10} + ${small}.`;
    return "Hoeveel zijn het er samen?";
  }
  if (f.a > 10 && f.c < 10){ const s = f.a - 10; return `${f.a} ${MINUS} ${s} = 10, en dan nog ${f.b-s} eraf.`; }
  if (f.a > 10) return `Kijk naar de eenheden: ${f.a%10} ${MINUS} ${f.b}.`;
  return "Hoeveel blijven er over?";
}

// Tens green, units yellow, as the homework colours them. Whole tens are one block, a number with units splits its digits.
export const numHTML = n => n % 10 === 0 ? `<span class="tn">${n}</span>`
  : n < 10 ? `<span class="en">${n}</span>`
  : `<span class="tn">${Math.floor(n / 10)}</span><span class="en">${n % 10}</span>`;

// No sentence on purpose: the child does not read fluently yet. For minus the removed rods or dots are crossed out.
function tensHTML(f){
  const group = (n, rodsOut = 0, dotsOut = 0) => {
    const r = Math.floor(n / 10), d = n % 10, mark = (i, total, out) => i >= total - out ? " x" : "";
    return '<div class="tgrp">'
      + Array.from({ length: r }, (_, i) => `<span class="rod${mark(i, r, rodsOut)}"></span>`).join("")
      + Array.from({ length: d }, (_, i) => `<span class="bol${mark(i, d, dotsOut)}"></span>`).join("")
      + "</div>";
  };
  const o = f.op === "+" ? "+" : MINUS;
  const blocks = f.op === "+" ? group(f.a) + group(f.b) : f.b < 10 ? group(f.a, 0, f.b) : group(f.a, f.b / 10, 0);
  return `<p class="tesum">${numHTML(f.a)} ${o} ${numHTML(f.b)}</p><div class="blocks">${blocks}</div>`;
}

export const helpPlusmin = f => f.tens ? tensHTML(f) : framesHTML(cellsFor(f)) + `<p class="hint">${hintFor(f)}</p>`;

// The dots on request: no hint, because the hint gives the answer away.
export const bars = (f, { boat = false } = {}) => f.tens ? tensHTML(f) : framesHTML(boat && isBridge(f) ? boatCellsFor(f) : cellsFor(f));

export const plusmin = {
  id: "plusmin",
  name: "Plus en min",
  levels: LEVELS,
  facts: cfg => onlyOps(cfg) ? levelFacts(cfg.level).filter(f => f.op === cfg.ops) : levelFacts(cfg.level),
  help: helpPlusmin,
  bars,
  boatHTML,
  boat: f => isBridge(f) ? boatSteps(f) : null
};
