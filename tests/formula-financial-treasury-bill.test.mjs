import { test } from "node:test";
import assert from "node:assert/strict";
import { evaluateFormulaCore } from "../lib/formula-core.mjs";

const ctx = { getCell: () => "", expandRange: () => [], namedRanges: {}, sheets: {}, currentSheet: "Sheet1" };
const ev = (formula) => evaluateFormulaCore(formula, ctx);
const near = (actual, expected, tolerance = 1e-12) => {
  assert.equal(typeof actual, "number");
  assert.ok(Math.abs(actual - expected) < tolerance, `${actual} != ${expected}`);
};

test("TBILLYIELD matches the Microsoft treasury bill example", () => {
  near(ev("=TBILLYIELD(DATE(2008,3,31),DATE(2008,6,1),98.45)"), 0.0914169629253426);
});

test("TBILLEQ calculates the bond-equivalent yield", () => {
  near(ev("=TBILLEQ(DATE(2008,3,31),DATE(2008,6,1),0.0914)"), 0.094151493565943);
});

test("treasury bill functions reject settlement on or after maturity", () => {
  assert.equal(ev("=TBILLYIELD(DATE(2008,6,1),DATE(2008,3,31),98.45)"), "#NUM!");
  assert.equal(ev("=TBILLEQ(DATE(2008,3,31),DATE(2008,3,31),0.09)"), "#NUM!");
});
