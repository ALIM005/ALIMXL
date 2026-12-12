import { test } from "node:test";
import assert from "node:assert/strict";
import { evaluateFormulaCore } from "../lib/formula-core.mjs";

const ctx = { getCell: () => "", expandRange: () => [], namedRanges: {}, sheets: {}, currentSheet: "Sheet1" };
const ev = (formula) => evaluateFormulaCore(formula, ctx);
const near = (actual, expected, tolerance = 1e-10) => {
  assert.equal(typeof actual, "number");
  assert.ok(Math.abs(actual - expected) < tolerance, `${actual} != ${expected}`);
};

test("BETA.INV and BETA.DIST round-trip", () => {
  const x = ev("=BETA.INV(0.7,2,3)");
  near(ev(`=BETA.DIST(${x},2,3,TRUE)`), 0.7);
});

test("CHISQ.INV and CHISQ.DIST round-trip", () => {
  const x = ev("=CHISQ.INV(0.7,5)");
  near(ev(`=CHISQ.DIST(${x},5,TRUE)`), 0.7);
});

test("F.INV and F.DIST round-trip", () => {
  const x = ev("=F.INV(0.7,5,10)");
  near(ev(`=F.DIST(${x},5,10,TRUE)`), 0.7);
});

test("GAMMA.INV and GAMMA.DIST round-trip", () => {
  const x = ev("=GAMMA.INV(0.7,2,3)");
  near(ev(`=GAMMA.DIST(${x},2,3,TRUE)`), 0.7);
});

test("NORM.INV and NORM.DIST round-trip", () => {
  const x = ev("=NORM.INV(0.7,10,2)");
  near(ev(`=NORM.DIST(${x},10,2,TRUE)`), 0.7);
});
