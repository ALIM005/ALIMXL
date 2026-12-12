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

test("BETADIST agrees with BETA.DIST", () => {
  near(ev("=BETADIST(0.4,2,3)"), ev("=BETA.DIST(0.4,2,3,TRUE)"));
});

test("CHIDIST agrees with CHISQ.DIST.RT", () => {
  near(ev("=CHIDIST(10,5)"), ev("=CHISQ.DIST.RT(10,5)"));
});

test("FDIST agrees with F.DIST.RT", () => {
  near(ev("=FDIST(3,5,10)"), ev("=F.DIST.RT(3,5,10)"));
});

test("GAMMADIST agrees with GAMMA.DIST", () => {
  near(ev("=GAMMADIST(5,2,3,TRUE)"), ev("=GAMMA.DIST(5,2,3,TRUE)"));
});

test("NORMDIST agrees with NORM.DIST", () => {
  near(ev("=NORMDIST(1.96,0,1,TRUE)"), ev("=NORM.DIST(1.96,0,1,TRUE)"));
});

test("POISSON agrees with POISSON.DIST", () => {
  near(ev("=POISSON(3,2,TRUE)"), ev("=POISSON.DIST(3,2,TRUE)"));
});

test("TDIST agrees with one-tailed and two-tailed distributions", () => {
  near(ev("=TDIST(2,10,1)"), ev("=T.DIST.RT(2,10)"));
  near(ev("=TDIST(2,10,2)"), ev("=T.DIST.2T(2,10)"));
});

test("TDIST rejects a negative x value", () => {
  assert.equal(ev("=TDIST(-1,10,1)"), "#NUM!");
});
