import { test } from "node:test";
import assert from "node:assert/strict";
import { evaluateFormulaCore } from "../lib/formula-core.mjs";

const ctx = { getCell: () => "", expandRange: () => [], namedRanges: {}, sheets: {}, currentSheet: "Sheet1" };
const ev = (formula) => evaluateFormulaCore(formula, ctx);
const near = (actual, expected, tolerance = 1e-12) => {
  assert.equal(typeof actual, "number");
  assert.ok(Math.abs(actual - expected) < tolerance, `${actual} != ${expected}`);
};
const settlement = "DATE(2020,1,15)";
const maturity = "DATE(2030,1,15)";
const checkModifiedDuration = (frequency, basis) => {
  const duration = ev(`=DURATION(${settlement},${maturity},0.06,0.055,${frequency},${basis})`);
  const modified = ev(`=MDURATION(${settlement},${maturity},0.06,0.055,${frequency},${basis})`);
  near(modified, duration / (1 + 0.055 / frequency));
};

test("MDURATION relates to DURATION for annual coupons", () => {
  checkModifiedDuration(1, 0);
});

test("MDURATION relates to DURATION for semiannual coupons", () => {
  checkModifiedDuration(2, 0);
});

test("MDURATION relates to DURATION for quarterly coupons", () => {
  checkModifiedDuration(4, 0);
});

test("MDURATION relates to DURATION with actual/actual basis", () => {
  checkModifiedDuration(2, 1);
});
