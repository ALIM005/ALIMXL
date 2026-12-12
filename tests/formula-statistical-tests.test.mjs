import { test } from "node:test";
import assert from "node:assert/strict";
import { evaluateFormulaCore } from "../lib/formula-core.mjs";

const cells = {
  A1: 3, A2: 4, A3: 5, A4: 6, A5: 7,
  B1: 2, B2: 4, B3: 6, B4: 8, B5: 10,
  C1: 1, C2: 2, C3: 3, C4: 4,
  D1: 0.1, D2: 0.2, D3: 0.3, D4: 0.4,
  E1: 3, E2: 5, E3: 7, E4: 9,
};
const colRow = (key) => [key.match(/[A-Z]+/)[0], Number(key.match(/\d+/)[0])];
const sheet = {
  name: "Sheet1",
  cells: Object.fromEntries(Object.entries(cells).map(([key, value]) => [key, { value }])),
};
const ctx = {
  sheet,
  allSheets: [sheet],
  getCell: (key) => cells[key.split("!").pop().toUpperCase()] ?? "",
  expandRange: (range) => {
    const [start, end] = range.split("!").pop().toUpperCase().split(":");
    const [c1, r1] = colRow(start);
    const [c2, r2] = colRow(end);
    const out = [];
    for (let c = c1.charCodeAt(0); c <= c2.charCodeAt(0); c += 1) {
      for (let r = r1; r <= r2; r += 1) out.push(cells[String.fromCharCode(c) + r] ?? "");
    }
    return out;
  },
};
const ev = (formula) => evaluateFormulaCore(formula, ctx);
const near = (formula, expected, tolerance = 1e-12) => {
  const actual = Number(ev(formula));
  assert.ok(Math.abs(actual - expected) < tolerance, `${formula} => ${actual}, expected ${expected}`);
};

test("Z.TEST and ZTEST calculate one-tailed probabilities", () => {
  near("=Z.TEST(A1:A5,4)", 0.0786496035251426);
  assert.equal(ev("=ZTEST(A1:A5,4)"), ev("=Z.TEST(A1:A5,4)"));
  near("=Z.TEST(A1:A5,4,2)", 0.131776238641487);
});

test("T.TEST and TTEST support paired, pooled, and unequal-variance tests", () => {
  assert.equal(ev("=TTEST(A1:A5,B1:B5,2,1)"), ev("=T.TEST(A1:A5,B1:B5,2,1)"));
  near("=T.TEST(A1:A5,B1:B5,2,1)", 0.230199641080497);
  near("=T.TEST(A1:A5,B1:B5,2,2)", 0.54473730080449);
  near("=T.TEST(A1:A5,B1:B5,2,3)", 0.550864556965226);
});

test("F.TEST and FTEST calculate two-tailed variance probabilities", () => {
  assert.equal(ev("=FTEST(A1:A5,B1:B5)"), ev("=F.TEST(A1:A5,B1:B5)"));
  near("=F.TEST(A1:A5,B1:B5)", 0.208);
});

test("CHISQ.TEST and CHITEST calculate goodness-of-fit probabilities", () => {
  assert.equal(ev("=CHITEST(A1:A4,E1:E4)"), ev("=CHISQ.TEST(A1:A4,E1:E4)"));
  near("=CHISQ.TEST(A1:A4,E1:E4)", 0.62117204682886);
});

test("PROB sums probabilities within the inclusive interval", () => {
  near("=PROB(C1:C4,D1:D4,2,3)", 0.5);
  near("=PROB(C1:C4,D1:D4,2)", 0.2);
  near("=PROB(C1:C4,D1:D4,2,3.5)", 0.5);
});
