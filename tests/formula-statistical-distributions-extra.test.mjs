import { test } from "node:test";
import assert from "node:assert/strict";
import { evaluateFormulaCore } from "../lib/formula-core.mjs";

const cells = { A1: 1, A2: 2, A3: 3, A4: 4, A5: 10 };
const colRow = (key) => [key.match(/[A-Z]+/)[0], Number(key.match(/\d+/)[0])];
const sheet = {
  name: "Sheet1",
  cells: Object.fromEntries(Object.entries(cells).map(([key, value]) => [key, { value }])),
};
const ctx = {
  sheet,
  allSheets: [sheet],
  getCell: (key) => cells[key] ?? "",
  expandRange: (range) => {
    const [start, end] = range.split(":");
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
const near = (actual, expected, tolerance = 1e-12) => {
  assert.equal(typeof actual, "number");
  assert.ok(Math.abs(actual - expected) < tolerance, `${actual} != ${expected}`);
};

test("BINOM.INV agrees with CRITBINOM", () => {
  near(ev("=BINOM.INV(10,0.5,0.7)"), 6);
  assert.equal(ev("=CRITBINOM(10,0.5,0.7)"), ev("=BINOM.INV(10,0.5,0.7)"));
});

test("HYPGEOM.DIST probability mass agrees with HYPGEOMDIST", () => {
  near(ev("=HYPGEOM.DIST(2,5,10,20,FALSE)"), 0.348297213622292);
  assert.equal(ev("=HYPGEOMDIST(2,5,10,20)"), ev("=HYPGEOM.DIST(2,5,10,20,FALSE)"));
});

test("HYPGEOM.DIST supports cumulative probability", () => {
  near(ev("=HYPGEOM.DIST(2,5,10,20,TRUE)"), 0.5);
});

test("NEGBINOM.DIST probability mass agrees with NEGBINOMDIST", () => {
  near(ev("=NEGBINOM.DIST(3,2,0.5,FALSE)"), 0.125);
  assert.equal(ev("=NEGBINOMDIST(3,2,0.5)"), ev("=NEGBINOM.DIST(3,2,0.5,FALSE)"));
});

test("NEGBINOM.DIST supports cumulative probability", () => {
  near(ev("=NEGBINOM.DIST(3,2,0.5,TRUE)"), 0.8125);
});

test("SKEW.P calculates population skewness", () => {
  near(ev("=SKEW.P(A1:A5)"), 1.13841995766062);
});

test("CONFIDENCE.T calculates the confidence interval half-width", () => {
  near(ev("=CONFIDENCE.T(0.05,2,10)"), 1.43071381194133);
});
