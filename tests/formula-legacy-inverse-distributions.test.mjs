import { test } from "node:test";
import assert from "node:assert/strict";
import { evaluateFormulaCore } from "../lib/formula-core.mjs";

const ctx = {
  getCell: () => "",
  expandRange: () => [],
  namedRanges: {},
  sheets: {},
  currentSheet: "Sheet1",
};

const ev = (formula) => evaluateFormulaCore(formula, ctx);
const near = (actual, expected, tolerance = 1e-12) => {
  assert.equal(typeof actual, "number");
  assert.ok(Math.abs(actual - expected) < tolerance, `${actual} != ${expected}`);
};

test("BETAINV agrees with BETA.INV", () => {
  near(ev("=BETAINV(0.5,2,3)"), ev("=BETA.INV(0.5,2,3)"));
});

test("CHIINV agrees with CHISQ.INV.RT", () => {
  near(ev("=CHIINV(0.05,10)"), ev("=CHISQ.INV.RT(0.05,10)"));
});

test("FINV agrees with F.INV.RT", () => {
  near(ev("=FINV(0.05,5,10)"), ev("=F.INV.RT(0.05,5,10)"));
});

test("GAMMAINV agrees with GAMMA.INV", () => {
  near(ev("=GAMMAINV(0.5,2,3)"), ev("=GAMMA.INV(0.5,2,3)"));
});

test("NORMINV agrees with NORM.INV", () => {
  near(ev("=NORMINV(0.975,0,1)"), ev("=NORM.INV(0.975,0,1)"));
  near(ev("=NORMINV(0.975,0,1)"), 1.959963984540054, 1e-12);
});

test("legacy inverse distributions reject invalid probabilities", () => {
  assert.equal(ev("=BETAINV(0,2,3)"), "#NUM!");
  assert.equal(ev("=CHIINV(1.2,10)"), "#NUM!");
});
