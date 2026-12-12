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
const near = (actual, expected) => {
  assert.equal(typeof actual, "number");
  assert.ok(Math.abs(actual - expected) < 1e-12, `${actual} != ${expected}`);
};

const settlement = "DATE(2024,1,1)";
const maturity = "DATE(2024,7,1)";

test("DISC calculates the discount rate", () => {
  assert.equal(ev(`=DISC(${settlement},${maturity},95,100,0)`), 0.1);
});

test("PRICEDISC calculates the discounted price", () => {
  assert.equal(ev(`=PRICEDISC(${settlement},${maturity},0.1,100,0)`), 95);
});

test("YIELDDISC calculates the discount yield", () => {
  near(ev(`=YIELDDISC(${settlement},${maturity},95,100,0)`), 5 / 95 * 2);
});

test("INTRATE calculates the investment rate", () => {
  near(ev(`=INTRATE(${settlement},${maturity},95,100,0)`), 5 / 95 * 2);
});

test("RECEIVED calculates maturity value from discount", () => {
  assert.equal(ev(`=RECEIVED(${settlement},${maturity},95,0.1,0)`), 100);
});

test("discount functions reject invalid dates and rates", () => {
  assert.equal(ev(`=DISC(${maturity},${settlement},95,100,0)`), "#NUM!");
  assert.equal(ev(`=PRICEDISC(${settlement},${maturity},0,100,0)`), "#NUM!");
  assert.equal(ev(`=RECEIVED(${settlement},${maturity},95,0,0)`), "#NUM!");
});
