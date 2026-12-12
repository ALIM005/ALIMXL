import { test } from "node:test";
import assert from "node:assert/strict";
import { evaluateFormulaCore } from "../lib/formula-core.mjs";

const ctx = { getCell: () => "", expandRange: () => [], namedRanges: {}, sheets: {}, currentSheet: "Sheet1" };
const ev = (formula) => evaluateFormulaCore(formula, ctx);

test("HIJRIDATE converts a Gregorian date to Hijri", () => {
  assert.equal(ev("=HIJRIDATE(DATE(2024,4,14))"), "৫ শাওয়াল ১৪৪৫ হিজরি");
});

test("HIJRIDATE converts the start of 2020", () => {
  assert.equal(ev("=HIJRIDATE(DATE(2020,1,1))"), "৬ জমাদিউল আউয়াল ১৪৪১ হিজরি");
});

test("BIJOY2UNICODE converts a Bijoy character", () => {
  assert.equal(ev('=BIJOY2UNICODE("Av")'), "আ");
});

test("BIJOY2UNICODE preserves an empty string", () => {
  assert.equal(ev('=BIJOY2UNICODE("")'), "");
});
