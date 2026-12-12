import { test } from "node:test";
import assert from "node:assert/strict";
import { evaluateFormulaCore } from "../lib/formula-core.mjs";

const ctx = { getCell: () => "", expandRange: () => [], namedRanges: {}, sheets: {}, currentSheet: "Sheet1" };
const ev = (formula) => evaluateFormulaCore(formula, ctx);

test("TAKAWORDS formats a whole Taka amount", () => {
  assert.equal(ev("=TAKAWORDS(100)"), "এক শত টাকা মাত্র");
});

test("TAKAWORDS formats Taka and Poisha together", () => {
  assert.equal(ev("=TAKAWORDS(1234.56)"), "এক হাজার দুই শত চৌত্রিশ টাকা ছাপ্পান্ন পয়সা মাত্র");
});

test("TAKAWORDS handles zero and negative amounts", () => {
  assert.equal(ev("=TAKAWORDS(0)"), "শূন্য টাকা মাত্র");
  assert.equal(ev("=TAKAWORDS(-1)"), "ঋণাত্মক এক টাকা মাত্র");
});

test("TAKAWORDS formats amounts in lakh", () => {
  assert.equal(ev("=TAKAWORDS(1000000)"), "দশ লাখ টাকা মাত্র");
});

test("TAKAWORDS rejects non-numeric input", () => {
  assert.equal(ev('=TAKAWORDS("abc")'), "#VALUE!");
});
