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
const roundTrip = (frequency, basis) => {
  const price = ev(`=PRICE(${settlement},${maturity},0.06,0.055,100,${frequency},${basis})`);
  assert.equal(typeof price, "number");
  near(ev(`=YIELD(${settlement},${maturity},0.06,${price},100,${frequency},${basis})`), 0.055);
};

test("PRICE and YIELD round-trip with annual coupons", () => {
  roundTrip(1, 0);
});

test("PRICE and YIELD round-trip with semiannual coupons", () => {
  roundTrip(2, 0);
});

test("PRICE and YIELD round-trip with quarterly coupons", () => {
  roundTrip(4, 0);
});

test("PRICE and YIELD round-trip with actual/actual basis", () => {
  roundTrip(2, 1);
});

test("PRICE and YIELD round-trip with European 30/360 basis", () => {
  roundTrip(2, 4);
});
