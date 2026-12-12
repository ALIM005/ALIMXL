import { test } from "node:test";
import assert from "node:assert/strict";
import { evaluateFormulaCore } from "../lib/formula-core.mjs";

const ctx = { getCell: () => "", expandRange: () => [], namedRanges: {}, sheets: {}, currentSheet: "Sheet1" };
const ev = (formula) => evaluateFormulaCore(formula, ctx);

test("AMOUNTWORDS formats whole Taka amounts", () => {
  assert.equal(ev("=AMOUNTWORDS(100)"), "One hundred Taka only");
  assert.equal(ev("=AMOUNTWORDS(0)"), "Zero Taka only");
});

test("AMOUNTWORDS formats Taka and Poisha amounts", () => {
  assert.equal(ev("=AMOUNTWORDS(1234.56)"), "One thousand two hundred thirty-four Taka and fifty-six Poisha only");
});

test("BANGLADATE converts Gregorian dates to the Bangla calendar", () => {
  assert.equal(ev("=BANGLADATE(DATE(2020,1,1))"), "১৭ পৌষ ১৪২৬ বঙ্গাব্দ");
  assert.equal(ev("=BANGLADATE(DATE(2024,4,14))"), "১ বৈশাখ ১৪৩১ বঙ্গাব্দ");
});

test("BANGLAMONTHOF and BANGLAWEEKDAY return Bangla names", () => {
  assert.equal(ev("=BANGLAMONTHOF(DATE(2020,1,1))"), "পৌষ");
  assert.equal(ev("=BANGLAWEEKDAY(DATE(2020,1,1))"), "বুধবার");
});
